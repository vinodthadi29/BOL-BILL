export const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[०-९]/g,c=>String(c.charCodeAt(0)-2406)).replace(/[౦-౯]/g,c=>String(c.charCodeAt(0)-3174)).trim()
export const amounts = s => [...normalize(s).matchAll(/\d[\d,]*(?:\.\d+)?/g)].map(m=>Number(m[0].replaceAll(',','')))
export const balance = (id, rows) => Math.round(rows.filter(t=>t.customerId===id).reduce((s,t)=>s+(t.type==='credit'?1:-1)*Math.round(t.amount*100),0))/100
export function candidates(text, customers) {
  const s=normalize(text)
  const full=customers.filter(c=>s.includes(normalize(c.name)) || (c.note && s.includes(normalize(c.note))))
  if(full.length) return full
  return customers.filter(c=>[c.nickname,...(c.aliases||[])].filter(Boolean).some(a=>s.includes(normalize(a))))
}
export function parse(text, customers, context) {
  const s=normalize(text)
  if(/daily summary|aaj ka hisaab|today.*summary|రోజు.*లెక్క|आज का हिसाब/.test(s)) return {action:'summary'}
  const parts=s.split(/[,;](?!\d)|\s+and\s+|\s+aur\s+/).filter(Boolean)
  const entries=[]
  for(const part of parts){
    let matches=candidates(part,customers)
    if(!matches.length && /\b(he|she|him|her|athanu|aame|usne|usko)\b|అతను|ఆమె|उसने/.test(part) && context) matches=customers.filter(c=>c.id===context)
    if(matches.length!==1) return {error:matches.length?'Which customer? '+matches.map(c=>c.name+' ('+c.note+')').join(' or '):'Please say a saved customer name.', choices:matches}
    const customer=matches[0]
    if(/how much|balance|kitna|kitne|baaki|outstanding|owe|ఎంత|बाकी/.test(part)) return parts.length===1?{action:'balance',customer}:{error:'Ask for balances separately.'}
    if(/reminder|yaad dilao|రిమైండర్|याद/.test(part)) return {action:'reminder',customer}
    const nums=amounts(part)
    if(nums.length!==1 || !Number.isFinite(nums[0]) || nums[0]<=0 || nums[0]>10000000 || Math.round(nums[0]*100)/100!==nums[0]) return {error:'Please say one clear positive amount per transaction (up to two decimal places).'}
    const payment=/paid|payment|jama|de diye|receive|ichadu|ichindi|icharu|చెల్లి|ఇచ్చ|किया|दिए|जमा/.test(part)
    const credit=/add|credit|udhaar|udhar|likho|rayi|అప్పు|రాయి|రాయండి|उधार|लिखो/.test(part)
    if(payment===credit) return {error:'Please specify either credit or payment, not both.'}
    entries.push({customer,action:payment?'payment':'credit',amount:nums[0]})
  }
  return {action:'batch',entries}
}
export function warnings(entries, rows, now=Date.now()) {
  const out=[]; const running=new Map()
  for(const e of entries){
    const id=e.customer.id, b=running.get(id)??balance(id,rows)
    if(e.action==='payment' && e.amount>b) out.push(`${e.customer.name}: payment exceeds balance; creates advance credit.`)
    if(rows.some(t=>t.customerId===id && t.type===e.action && t.amount===e.amount && now-t.createdAt<120000 && !t.reversalOf) || entries.filter(x=>x.customer.id===id&&x.action===e.action&&x.amount===e.amount).length>1) out.push(`${e.customer.name}: possible duplicate entry.`)
    running.set(id,b+(e.action==='credit'?e.amount:-e.amount))
  }
  return [...new Set(out)]
}
