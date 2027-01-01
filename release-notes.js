// Plain text bullets keep the offline reader and store copy in sync.
// @ts-check
const fs=require('node:fs')
const {execFileSync}=require('node:child_process')
const {ios}=require('./version.json')
const semver=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/
/** @typedef {{title:string,items:string[]}} Section */
/** @typedef {{version:string,groups:Section[]}} Release */
/** @param {string} text */
function parse(text){
 /** @type {Release[]} */
 const entries=[]
 /** @type {Release|undefined} */
 let entry
 /** @type {Section|null|undefined} */
 let section
 for(const line of text.split(/\r?\n/)){
  if(line.startsWith('## ')){
   const version=line.slice(3).trim()
   if(version!=='Unreleased'&&!semver.test(version)||entries.some(e=>e.version===version))throw Error('Invalid or duplicate heading '+version)
   entry={version,groups:[]}
   entries.push(entry)
   section=null
  }else if(line.startsWith('### ')){
   const title=line.slice(4).trim()
   if(!entry||!['Added','Changed','Fixed','Removed','Internal'].includes(title))throw Error('Invalid category '+title)
   section={title,items:[]}
   if(title!=='Internal')entry.groups.push(section)
  }else if(line.startsWith('- ')){
   if(!section)throw Error('Missing category for '+line)
   section.items.push(line.slice(2).trim())
  }else if(entry&&line.trim())throw Error('Expected a changelog bullet: '+line)
 }
 if(entries[0]?.version!=='Unreleased')throw Error('Keep Unreleased at the top')
 return entries.filter(e=>e.groups.some(g=>g.items.length))
}
/** @param {Release|undefined} entry */
function notes(entry){
 if(!entry)throw Error('No player notes to generate')
 return entry.groups.filter(g=>g.items.length).map(g=>g.title+'\n'+g.items.map(s=>'• '+s).join('\n')).join('\n\n')+'\n'
}
const read=()=>parse(fs.readFileSync('CHANGELOG.md','utf8'))
function checkBuild(){
 const project=fs.readFileSync('mobile/ios/App/App.xcodeproj/project.pbxproj','utf8')
 for(const [key,value] of Object.entries({MARKETING_VERSION:ios.version,CURRENT_PROJECT_VERSION:ios.build})){
  const fields=[...project.matchAll(new RegExp(key+' = ([^;]+);','g'))]
  if(!fields.length||fields.some(m=>m[1]!==String(value)))throw Error('Sync '+key+' with version.json')
 }
}
/** @param {string} log @param {string} category @param {string} item */
function addNote(log,category,item){
  if(!['Added','Changed','Fixed','Removed','Internal'].includes(category)||!item||/[\r\n]/.test(item))
   throw Error('Expected category and a single line of text')
  const end=log.search(/^## \d/m)
  const current=end<0?log:log.slice(0,end)
  if(current.split(/\r?\n/).includes('- '+item))throw Error('Duplicate note')
  const heading='### '+category+'\n'
  const changed=current.includes(heading)
   ? current.replace(heading,()=>heading+'- '+item+'\n')
   : current.trimEnd()+'\n\n'+heading+'- '+item+'\n\n'
  return changed+(end<0?'':log.slice(end))
}
/** @param {string|undefined} command */
function run(command){
 const [latest]=read()
 /** @param {string[]} args */
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
 if(command==='add'){
  const [, , ,category="",...words]=process.argv
  const item=words.join(' ').trim()
  const next=addNote(fs.readFileSync('CHANGELOG.md','utf8'),category,item)
  const entry=parse(next)[0]
  if(entry?.version==='Unreleased'&&notes(entry).length>4000)throw Error('Shorten the App Store copy')
  fs.writeFileSync('CHANGELOG.md',next)
  if(entry?.version==='Unreleased')run('draft')
  return
 }
 if(command==='history'){
  const base=git('describe','--tags','--match','v[0-9]*','--abbrev=0','--always')
  const since=base.startsWith('v')?base:'8c637c8'
  console.log(git('log','--oneline',since+'..HEAD'), '\nWorking changes\n'+git('status','--short','--untracked-files=no'))
  return
 }
 if(!semver.test(ios.version))throw Error('Invalid version.json target')
 const draft=latest?.version==='Unreleased'
 const file='releases/'+ios.version+(draft?'.draft':'')+'.md'
 const body=notes(latest)
 if(body.length>4000)throw Error('Shorten the App Store copy')
 if(command==='check'){
  checkBuild()
  if(!draft&&latest?.version!==ios.version||fs.readFileSync(file,'utf8')!==body)throw Error('Regenerate release notes')
  return
 }
 if(command==='draft'){
  if(!draft)throw Error('Add player notes under Unreleased first')
  fs.mkdirSync('releases',{recursive:true})
  fs.writeFileSync(file,body)
  console.log(file)
  return
 }
 if(command==='prepare'){
  run('check')
  if(!draft||read().some(e=>e.version===ios.version))throw Error('No new version to prepare')
  const log=fs.readFileSync('CHANGELOG.md','utf8')
  fs.writeFileSync('releases/'+ios.version+'.md',body,{flag:'wx'})
  fs.writeFileSync('CHANGELOG.md',log.replace(/^## Unreleased$/m,'## Unreleased\n\n## '+ios.version))
  fs.unlinkSync(file)
  return
 }
 if(command==='tag'){
  run('check')
  if(draft||git('status','--porcelain','--untracked-files=no')||git('rev-parse','main')!==git('rev-parse','HEAD'))throw Error('Tag only a clean, promoted release')
  git('tag','-a','v'+ios.version,'-F',file,'HEAD')
  return
 }
 throw Error('Expected draft, check, prepare, history or tag')
}
if(require.main===module)run(process.argv[2])
module.exports={addNote,parse,notes,read,checkBuild}
