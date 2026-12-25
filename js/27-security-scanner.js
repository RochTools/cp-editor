// ===== LOCAL STATIC SECURITY SCANNER (VISIBLE INLINE REPORT) =====
(function initSecurityScanner(){
  const button = document.getElementById('btnSecurityScan');
  const panel = document.getElementById('securityReportInline');
  const summary = document.getElementById('securityInlineSummary');
  const results = document.getElementById('securityInlineResults');
  const close = document.getElementById('securityInlineClose');
  if (!button || !panel || !summary || !results) return;

  const rules = [
    {level:'high',title:'HTML injection sink (innerHTML / outerHTML)',re:/\.(?:innerHTML|outerHTML)\s*=/gi,why:'Putting untrusted data into HTML can allow injection.'},
    {level:'high',title:'Dynamic code execution (eval / Function)',re:/\b(?:eval\s*\(|new\s+Function\s*\()/gi,why:'This can run text as JavaScript.'},
    {level:'high',title:'JavaScript URL',re:/javascript\s*:/gi,why:'A javascript: URL can run script.'},
    {level:'high',title:'document.write usage',re:/\bdocument\s*\.\s*write(?:ln)?\s*\(/gi,why:'This can insert unexpected HTML into the page.'},
    {level:'medium',title:'Inline event handler',re:/\bon[a-z]+\s*=\s*["']/gi,why:'Unsafe input in inline event handlers can be risky.'},
    {level:'medium',title:'External script reference',re:/<script\b[^>]*\bsrc\s*=\s*["']https?:\/\//gi,why:'An external script runs inside your page; check the domain.'},
    {level:'medium',title:'Network request',re:/\bfetch\s*\(|\bXMLHttpRequest\b/gi,why:'This code can send or receive data over the network.'},
    {level:'medium',title:'Iframe detected',re:/<iframe\b/gi,why:'An iframe can load external content.'},
    {level:'medium',title:'Browser storage / cookies',re:/\b(?:localStorage|sessionStorage|document\.cookie)\b/gi,why:'This accesses data stored in the browser.'},
    {level:'info',title:'Obfuscated code pattern',re:/\batob\s*\(|\bString\.fromCharCode\s*\(|\\x[0-9a-f]{2}/gi,why:'This may be legitimate; review the code.'},
    {level:'info',title:'Remote resource URL',re:/https?:\/\//gi,why:'Verify the domain of external resources.'}
  ];
  const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function runScan(){
    try {
      if (typeof editor !== 'undefined' && typeof currentLang !== 'undefined' && typeof codeStorage !== 'undefined') codeStorage[currentFile] = editor.getValue();
      const sources = [['HTML',codeStorage.html||''],['CSS',codeStorage.css||''],['JavaScript',codeStorage.js||'']];
      const found=[];
      for (const [lang,code] of sources) for (const rule of rules) {
        rule.re.lastIndex=0; let m, n=0;
        while ((m=rule.re.exec(code)) !== null && n<40) {
          found.push({lang,line:code.slice(0,m.index).split('\n').length,level:rule.level,title:rule.title,match:m[0],why:rule.why}); n++;
          if (!m[0].length) rule.re.lastIndex++;
        }
      }
      found.sort((a,b)=>({high:0,medium:1,info:2}[a.level]-{high:0,medium:1,info:2}[b.level]) || a.lang.localeCompare(b.lang) || a.line-b.line);
      const high=found.filter(x=>x.level==='high').length, medium=found.filter(x=>x.level==='medium').length, info=found.filter(x=>x.level==='info').length;
      summary.textContent=`Scan complete: ${found.length} results — High: ${high}, Medium: ${medium}, Info: ${info}`;
      results.innerHTML = found.length ? found.map(x=>`<div style="padding:10px;margin:7px 0;background:#1f2937;border-left:4px solid ${x.level==='high'?'#ef4444':x.level==='medium'?'#f59e0b':'#38bdf8'};border-radius:7px"><b>${'<i class="fas fa-circle"></i>'} ${esc(x.title)}</b><div style="color:#cbd5e1;margin-top:4px">${esc(x.lang)} — line ${x.line}</div><code>${esc(x.match)}</code><div style="color:#aab6c5;font-size:13px;margin-top:4px">${esc(x.why)}</div></div>`).join('') : '<div style="padding:12px;background:#064e3b;border-radius:8px;color:#a7f3d0">No known suspicious patterns found. This does not mean the code is 100% safe.</div>';
    } catch(err) {
      summary.textContent='Scan failed: '+(err && err.message ? err.message : String(err));
      results.textContent='Please try again.';
    }
  }
  button.addEventListener('click', function(){ panel.style.display='block'; runScan(); panel.scrollIntoView({behavior:'smooth',block:'nearest'}); });
  if (close) close.addEventListener('click',()=>{panel.style.display='none';});
})();
