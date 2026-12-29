/* TrainingOS · Painel do admin v2 (carregado só para admin) */
(function(){
if (window.__adm2) return; window.__adm2 = true;

/* ---------- utilidades ---------- */
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function n0(v){return Number(v||0);}
function int(v){return n0(v).toLocaleString('pt-BR');}
function brl(v){return 'R$ '+n0(v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});}
function brl3(v){return 'R$ '+n0(v).toLocaleString('pt-BR',{minimumFractionDigits:3,maximumFractionDigits:3});}
function pct(a,b){if(!b)return '—';return (a/b*100).toLocaleString('pt-BR',{maximumFractionDigits:1})+'%';}
function dBR(s){if(!s)return '—';var t=String(s);if(/^\d{4}-\d{2}-\d{2}$/.test(t)){var p=t.split('-');return p[2]+'/'+p[1]+'/'+p[0];}try{return new Date(t).toLocaleDateString('pt-BR');}catch(e){return '—';}}
function dhBR(s){if(!s)return '—';try{return new Date(s).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'});}catch(e){return '—';}}
function hoje(){var d=new Date(Date.now()-3*3600e3);return d.toISOString().slice(0,10);}
function addDias(iso,n){var d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function primeiroNome(n){return String(n||'').trim().split(/\s+/)[0]||'tudo bem';}
function loading(){return '<div class="loading"><div class="spin"></div></div>';}
function erroHtml(e){return '<div class="card"><p style="color:var(--err)">Não foi possível carregar: '+esc((e&&e.message)||e)+'</p></div>';}

async function PA(acao,p){var r=await sb.rpc('painel_admin',{acao:acao,p:p||{}});if(r.error)throw r.error;return r.data;}
window.__PA = PA;

/* ---------- dicionário de métricas ---------- */
var DEF = {
  cadastros:['Cadastros','Contas criadas no período (data do cadastro, horário de Brasília). Exclui admin, contas de teste e contas duplicadas.'],
  ativos:['Alunos ativos','Alunos que geraram OU registraram pelo menos 1 treino no período. Treino gerado pelo admin no painel não conta. É a mesma regra da aba Alunos.'],
  registraram:['Registraram treino','Alunos que anotaram carga/repetições de pelo menos 1 sessão no período.'],
  treinos:['Treinos gerados','Treinos gerados pelos próprios alunos válidos no período. O número menor embaixo ("todos") inclui admin, contas de teste e treinos gerados pelo painel.'],
  conversao:['Conversão Free → VIP','Novos pagantes no período ÷ (alunos Free no início do período + cadastros do período).'],
  novos_pagantes:['Novos pagantes','Alunos cujo PRIMEIRO pagamento confirmado caiu no período.'],
  churn:['Churn (cancelamento)','Assinaturas pagas canceladas no período ÷ (assinantes pagos no início do período + novos pagantes do período). Cortesias não entram.'],
  mrr:['MRR (receita mensal recorrente)','Soma do valor mensal das assinaturas Stripe ATIVAS com valor acima de zero. Não inclui cortesia nem cancelados. É quanto entra por mês se ninguém cancelar; não é o que foi pago no período (isso é a Receita).'],
  receita:['Receita líquida do período','Pagamentos confirmados na Stripe (pagos ou recuperados) dentro do período, já descontados os estornos do mesmo período. Por isso pode ficar menor que a soma dos pagamentos.'],
  pagantes_ativos:['Pagantes ativos','Assinaturas Stripe ativas com valor acima de zero (é o número que compõe o MRR).'],
  vip_plano:['VIP no app','Alunos com plano VIP liberado no app hoje. Inclui pagantes, cortesias e quem cancelou mas ainda está no período pago. Por isso é maior que "Pagantes ativos".'],
  cortesia:['Cortesias','VIP liberado sem cobrança (valor R$ 0).'],
  ltv:['LTV (média histórica)','Receita total acumulada ÷ número de alunos que já pagaram pelo menos uma vez. Com poucos meses de história, o número ainda vai subir.'],
  custo_ia:['Custo de IA','Custo estimado das chamadas de IA no período (geração de treino + Tobi), registrado em uso_ia a partir de 09/11/2026.'],
  custo_pagante:['Custo de IA por pagante','Custo de IA do período ÷ pagantes ativos.'],
  custo_treino:['Custo de IA por treino','Custo de IA só da geração de treinos ÷ treinos gerados por alunos no período.'],
  coorte:['Coortes por mês de cadastro','Cada linha é o grupo de alunos que se cadastrou naquele mês. D7/D14/D30 = % que teve atividade (gerou ou registrou treino) no 7º/14º/30º dia após o cadastro ou depois. Só entra na conta quem já completou aquele número de dias ("elegíveis").'],
  origem:['Origem','De onde o aluno veio: link de convite (pelo nome do link), canal/UTM salvos no primeiro acesso, "Sem origem" para cadastros anteriores ao rastreamento e "Direto / não identificado" para quem chegou sem UTM depois disso.'],
  em_risco:['Alunos em risco','Alunos em pelo menos um destes grupos: nunca acessou, cadastrou e não gerou treino, treino vencido, treino vencendo em até 7 dias, ou sem atividade há 7+ dias.'],
  vencimento:['Vencimento do treino','Data do último treino gerado + duração do treino (semanas × 7).'],
  sus:['SUS (usabilidade)','Questionário padrão de 10 frases, nota de 0 a 100. Acima de 68 é bom; acima de 80, excelente. Aparece 1 dia depois do 1º treino gerado.'],
  heart:['HEART (Google)','Cinco sinais de qualidade do app: Happiness (satisfação, nota SUS), Engagement (dos alunos ativos no período, quantos registraram treino), Adoption (cadastros dos últimos 14 dias que já registraram treino), Retention (coorte mais recente com alunos que já completaram 30 dias: quantos ainda tinham atividade no 30º dia) e Task success (sessões do modo série a série concluídas com 80%+ das séries, últimos 28 dias). Verde = meta atingida; as metas ficam em HEART_METAS no admin.js.'],
  sla:['SLA do suporte','Mensagens abertas há mais de 24 horas sem resposta ficam marcadas como atrasadas.']
};
function q(k){return '<button type="button" class="a2-q" data-def="'+k+'" aria-label="O que é '+esc(DEF[k]?DEF[k][0]:k)+'">?</button>';}
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('.a2-q'); if(!b)return;
  e.stopPropagation();
  var old=document.getElementById('a2-pop'); if(old){var same=old.dataset.k===b.dataset.def;old.remove();if(same)return;}
  var d=DEF[b.dataset.def]; if(!d)return;
  var p=document.createElement('div'); p.id='a2-pop'; p.dataset.k=b.dataset.def;
  p.innerHTML='<b>'+esc(d[0])+'</b><div>'+esc(d[1])+'</div>';
  document.body.appendChild(p);
  var r=b.getBoundingClientRect(); var w=Math.min(320,window.innerWidth-24);
  p.style.width=w+'px'; p.style.left=Math.max(12,Math.min(r.left+window.scrollX-w/2,window.scrollX+window.innerWidth-w-12))+'px'; p.style.top=(r.bottom+window.scrollY+6)+'px';
});
document.addEventListener('click',function(e){var p=document.getElementById('a2-pop');if(p&&!(e.target.closest&&e.target.closest('#a2-pop,.a2-q')))p.remove();});

/* ---------- modal de confirmação ---------- */
function a2Confirm(o){
  return new Promise(function(res){
    var ov=document.createElement('div'); ov.className='a2-ov';
    ov.innerHTML='<div class="a2-modal"><div class="a2-mt">'+esc(o.titulo||'Confirmar')+'</div><div class="a2-mb">'+(o.html||esc(o.texto||''))+'</div>'+
      (o.campo?'<textarea class="a2-in" id="a2-campo" rows="3" placeholder="'+esc(o.campo)+'"></textarea><div class="a2-err" id="a2-cerr"></div>':'')+
      '<div class="a2-mf"><button class="a2-btn" data-r="0">'+esc(o.cancelar||'Cancelar')+'</button><button class="a2-btn '+(o.perigo?'a2-danger':'a2-pri')+'" data-r="1">'+esc(o.ok||'Confirmar')+'</button></div></div>';
    document.body.appendChild(ov);
    function fim(v){ov.remove();res(v);}
    ov.addEventListener('click',function(e){if(e.target===ov)fim(false);});
    ov.querySelector('[data-r="0"]').onclick=function(){fim(false);};
    ov.querySelector('[data-r="1"]').onclick=function(){
      if(o.campo){var v=(document.getElementById('a2-campo').value||'').trim();if(o.campoObrigatorio&&!v){document.getElementById('a2-cerr').textContent='Campo obrigatório.';return;}fim(v||true);return;}
      fim(true);
    };
  });
}
window.a2Confirm=a2Confirm;

/* ---------- CSV com auditoria ---------- */
function csvCell(v){if(v==null)return '';if(typeof v==='object')v=JSON.stringify(v);var s=String(v);if(/[;"\n\r]/.test(s))s='"'+s.replace(/"/g,'""')+'"';return s;}
async function exportarCSV(nome,cols,linhas,filtros){
  var ok=await a2Confirm({titulo:'Exportar CSV',texto:'Exportar '+linhas.length+' linha(s) de "'+nome+'"? O arquivo contém dados pessoais (nome e e-mail). A exportação fica registrada na auditoria.',ok:'Exportar'});
  if(!ok)return;
  var txt='﻿'+cols.map(function(c){return csvCell(c[1]);}).join(';')+'\n'+linhas.map(function(l){return cols.map(function(c){return csvCell(typeof c[0]==='function'?c[0](l):l[c[0]]);}).join(';');}).join('\n');
  var blob=new Blob([txt],{type:'text/csv;charset=utf-8'}); var a=document.createElement('a');
  a.href=URL.createObjectURL(blob); a.download='tbf-'+nome.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-'+hoje()+'.csv'; document.body.appendChild(a); a.click(); setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},1000);
  try{await PA('log',{acao:'exportar_csv',alvo:nome,linhas:linhas.length,filtros:filtros||{}});}catch(e){}
}

/* ---------- período ---------- */
var PER={tipo:'30',ini:null,fim:null};
try{var sp=JSON.parse(localStorage.getItem('tos_a2_per')||'null');if(sp&&sp.tipo)PER=sp;}catch(e){}
function perParams(){
  if(PER.tipo==='custom'&&PER.ini&&PER.fim)return {ini:PER.ini,fim:PER.fim};
  var d=parseInt(PER.tipo,10)||30; return {ini:addDias(hoje(),-(d-1)),fim:hoje()};
}
function perHtml(){
  var o=[['7','7 dias'],['30','30 dias'],['90','90 dias'],['custom','Personalizado']];
  var p=perParams();
  return '<div class="a2-per">'+o.map(function(x){return '<button class="a2-chip'+(PER.tipo===x[0]?' on':'')+'" data-per="'+x[0]+'">'+x[1]+'</button>';}).join('')+
    '<span class="a2-perc"'+(PER.tipo==='custom'?'':' style="display:none"')+'><input type="date" id="a2-ini" value="'+p.ini+'"> até <input type="date" id="a2-fim" value="'+p.fim+'"><button class="a2-chip" id="a2-aplica">Aplicar</button></span>'+
    '<span class="a2-perlbl">'+dBR(p.ini)+' a '+dBR(p.fim)+'</span></div>';
}
function ligarPer(root,cb){
  root.querySelectorAll('[data-per]').forEach(function(b){b.onclick=function(){PER.tipo=b.dataset.per;if(PER.tipo==='custom'){var p=perParams();PER.ini=PER.ini||p.ini;PER.fim=PER.fim||p.fim;}salvaPer();cb();};});
  var ap=root.querySelector('#a2-aplica'); if(ap)ap.onclick=function(){var i=root.querySelector('#a2-ini').value,f=root.querySelector('#a2-fim').value;if(!i||!f||i>f){alert('Escolha um período válido.');return;}PER={tipo:'custom',ini:i,fim:f};salvaPer();cb();};
}
function salvaPer(){try{localStorage.setItem('tos_a2_per',JSON.stringify(PER));}catch(e){}}

/* ---------- gráfico simples ---------- */
function grafico(serie){
  if(!serie||!serie.length)return '';
  var W=Math.max(300,serie.length*14),H=150,pad=22;
  var maxC=Math.max(1,Math.max.apply(null,serie.map(function(s){return n0(s.cadastros);})),Math.max.apply(null,serie.map(function(s){return n0(s.ativos);})));
  var bw=(W-pad*2)/serie.length;
  var bars=serie.map(function(s,i){var h=n0(s.cadastros)/maxC*(H-pad*2);return '<rect x="'+(pad+i*bw+1).toFixed(1)+'" y="'+(H-pad-h).toFixed(1)+'" width="'+Math.max(1,bw-2).toFixed(1)+'" height="'+h.toFixed(1)+'" rx="2" fill="var(--g)" opacity=".75"><title>'+dBR(s.dia)+': '+s.cadastros+' cadastros</title></rect>';}).join('');
  var pts=serie.map(function(s,i){return (pad+i*bw+bw/2).toFixed(1)+','+(H-pad-n0(s.ativos)/maxC*(H-pad*2)).toFixed(1);}).join(' ');
  var dots=serie.map(function(s,i){return '<circle cx="'+(pad+i*bw+bw/2).toFixed(1)+'" cy="'+(H-pad-n0(s.ativos)/maxC*(H-pad*2)).toFixed(1)+'" r="2.5" fill="var(--vip)"><title>'+dBR(s.dia)+': '+s.ativos+' ativos</title></circle>';}).join('');
  var lbl='<text x="'+pad+'" y="'+(H-6)+'" font-size="10" fill="var(--muted)">'+dBR(serie[0].dia)+'</text><text x="'+(W-pad)+'" y="'+(H-6)+'" font-size="10" fill="var(--muted)" text-anchor="end">'+dBR(serie[serie.length-1].dia)+'</text><text x="'+pad+'" y="12" font-size="10" fill="var(--muted)">máx. '+maxC+'</text>';
  return '<div style="overflow-x:auto"><svg viewBox="0 0 '+W+' '+H+'" width="100%" height="180" preserveAspectRatio="none" style="min-width:300px">'+'<line x1="'+pad+'" x2="'+(W-pad)+'" y1="'+(H-pad)+'" y2="'+(H-pad)+'" stroke="var(--border)"/>'+bars+'<polyline points="'+pts+'" fill="none" stroke="var(--vip)" stroke-width="2"/>'+dots+lbl+'</svg></div><div class="a2-leg"><span><i style="background:var(--g)"></i>Cadastros por dia</span><span><i style="background:var(--vip)"></i>Alunos ativos por dia</span></div>';
}

function kpi(k,valor,sub){return '<div class="a2-kpi"><div class="a2-kl">'+esc(DEF[k]?DEF[k][0]:k)+' '+q(k)+'</div><div class="a2-kv">'+valor+'</div>'+(sub?'<div class="a2-ks">'+sub+'</div>':'')+'</div>';}

/* =================== DASHBOARD =================== */
async function renderDashboard(){
  var el=document.getElementById('dashboard-content'); if(!el)return;
  el.innerHTML=loading();
  var p=perParams();
  try{
    var rs=await Promise.all([PA('negocio',p),PA('coortes'),PA('origem',p),PA('saude'),PA('sus')]);
    var N=rs[0],C=rs[1]||[],O=rs[2]||[],S=rs[3]||{},U=rs[4]||{};
    var A=N.acumulado||{},K=N.periodo_kpis||{};
    var baseConv=n0(K.free_inicio)+n0(K.cadastros), baseChurn=n0(K.assinantes_inicio)+n0(K.novos_pagantes);
    var ltv=A.pagantes_historicos?n0(A.receita_total)/n0(A.pagantes_historicos):0;
    var porPlano=Object.keys(K.receita_por_plano||{}).map(function(k){return esc(k.toUpperCase())+' '+brl(K.receita_por_plano[k]);}).join(' · ');
    var h='';
    h+='<div class="card"><div class="ctitle">Período</div>'+perHtml()+
      '<div class="a2-note">Fora das métricas: '+A.excluidos_teste+' conta(s) de teste, '+A.excluidos_duplicados+' duplicada(s) e o admin. Todos os números desta tela saem de uma única fonte (função painel_admin).</div></div>';

    (function(){var ns=n0(A.ns_semana),na=n0(A.ns_semana_ant),dv=ns-na,nov=n0(A.ns_novos),at=n0(A.ns_novos_ativados),tx=nov?Math.round(at/nov*100):0;
      h+='<div class="card" style="border-color:var(--g)"><div class="ctitle" style="margin-bottom:4px">Métrica principal: alunos que treinaram nesta semana</div>'+
        '<div style="display:flex;gap:18px;flex-wrap:wrap;align-items:flex-end"><div><div style="font-size:40px;font-weight:900;color:var(--g);line-height:1">'+int(ns)+'</div><div class="a2-note" style="margin:4px 0 0">registraram ao menos 1 treino nos últimos 7 dias · semana anterior: '+int(na)+' ('+(dv>=0?'+':'')+dv+')</div></div>'+
        '<div><div style="font-size:26px;font-weight:800;color:'+(tx>=20?'var(--g)':'#f5b942')+';line-height:1">'+tx+'%</div><div class="a2-note" style="margin:4px 0 0">ativação: '+int(at)+' de '+int(nov)+' cadastros dos últimos 14 dias já registraram treino · meta 20%</div></div>'+
        '<div><div style="font-size:26px;font-weight:800;line-height:1">'+int(A.trial_ativos)+'</div><div class="a2-note" style="margin:4px 0 0">em teste VIP de 7 dias agora</div></div></div>'+
        '<div class="a2-note">Esta é a métrica que guia as decisões: quem registra treino volta, e quem volta assina. O Google Ads só deve ser ligado quando a ativação passar de 20%.</div></div>';})();
    h+=heartHtml(A,K,C,U);
    h+='<div class="a2-sec">Aquisição e uso <span>no período</span></div><div class="a2-grid">'+
      kpi('cadastros',int(K.cadastros))+
      kpi('ativos',int(K.ativos),pct(K.ativos,A.alunos)+' da base de '+int(A.alunos))+
      kpi('registraram',int(K.registraram),pct(K.registraram,K.ativos)+' dos ativos')+
      kpi('treinos',int(K.treinos_gerados),'todos: '+int(K.treinos_gerados_todos))+
    '</div>';
    h+='<div class="a2-sec">Receita <span>no período</span></div><div class="a2-grid">'+
      kpi('receita',brl(K.receita),porPlano||'sem pagamentos')+
      kpi('novos_pagantes',int(K.novos_pagantes))+
      kpi('conversao',pct(K.novos_pagantes,baseConv),int(K.novos_pagantes)+' ÷ '+int(baseConv))+
      kpi('churn',baseChurn?pct(K.cancelamentos,baseChurn):'—',int(K.cancelamentos)+' cancelamento(s) ÷ '+int(baseChurn))+
    '</div>';
    h+='<div class="a2-sec">Hoje <span>situação atual</span></div><div class="a2-grid">'+
      kpi('mrr',brl(K.mrr),int(K.pagantes_ativos)+' pagante(s) ativo(s)')+
      kpi('vip_plano',int(A.vip_plano),int(K.pagantes_ativos)+' pagantes + '+int(A.cortesia)+' cortesia + '+Math.max(0,n0(A.vip_plano)-n0(K.pagantes_ativos)-n0(A.cortesia))+' outros')+
      kpi('ltv',brl(ltv),brl(A.receita_total)+' ÷ '+int(A.pagantes_historicos)+' pagante(s)')+
      kpi('custo_ia',brl(K.custo_ia),'por pagante: '+(K.pagantes_ativos?brl(n0(K.custo_ia)/n0(K.pagantes_ativos)):'—')+' · por treino: '+(K.treinos_gerados?brl3(n0(K.custo_ia_geracao)/n0(K.treinos_gerados)):'—'))+
    '</div>';
    h+='<div class="card"><div class="ctitle">Cadastros e ativos por dia</div>'+grafico(N.serie)+'</div>';

    h+='<div class="card"><div class="ctitle">Por que um número difere do outro</div><ul class="a2-ul">'+
      '<li><b>MRR × VIP no app:</b> o MRR ('+brl(K.mrr)+') soma só as '+int(K.pagantes_ativos)+' assinaturas pagas ativas. O app tem '+int(A.vip_plano)+' alunos no VIP porque inclui '+int(A.cortesia)+' cortesia(s) e quem cancelou mas ainda está no período pago.</li>'+
      '<li><b>Preço anunciado × cobrado:</b> o VIP custa R$ 29,90 hoje, mas quem assinou na Black November paga R$ 19,99 por 12 meses. A lista por aluno está na aba Pagamentos.</li>'+
      '<li><b>Treinos gerados:</b> '+int(K.treinos_gerados)+' contam só alunos válidos; '+int(K.treinos_gerados_todos)+' incluem admin, contas de teste e treinos gerados pelo painel.</li>'+
      '<li><b>Custo de IA:</b> total '+brl(K.custo_ia)+', dos quais '+brl(K.custo_ia_geracao)+' na geração de treinos e o resto no Tobi.</li></ul></div>';

    /* coortes */
    h+='<div class="card"><div class="ctitle">Retenção por coorte '+q('coorte')+'</div><div class="a2-tw"><table class="a2-t"><thead><tr><th>Mês</th><th>Cadastros</th><th>Gerou treino</th><th>D7</th><th>D14</th><th>D30</th><th>Viraram VIP</th><th>Receita</th></tr></thead><tbody>'+
      C.map(function(c){function r(k,e){return c[e]?pct(c[k],c[e])+'<small> '+c[k]+'/'+c[e]+'</small>':'<span class="a2-mut">aguardando</span>';}
        return '<tr><td>'+esc(c.mes)+'</td><td>'+c.n+'</td><td>'+pct(c.gerou,c.n)+'</td><td>'+r('d7','elig7')+'</td><td>'+r('d14','elig14')+'</td><td>'+r('d30','elig30')+'</td><td>'+c.vip+' <small>'+pct(c.vip,c.n)+'</small></td><td>'+brl(c.receita)+'</td></tr>';}).join('')+
      '</tbody></table></div></div>';

    /* origem */
    h+='<div class="card"><div class="ctitle">Origem dos cadastros (período) '+q('origem')+'</div><div class="a2-tw"><table class="a2-t"><thead><tr><th>Canal</th><th>Cadastros</th><th>Perfil completo</th><th>Gerou treino</th><th>VIP</th><th>Conversão</th><th>Receita</th></tr></thead><tbody>'+
      (O.length?O.map(function(o){return '<tr><td>'+esc(o.canal)+'</td><td>'+o.cadastros+'</td><td>'+pct(o.perfil,o.cadastros)+'</td><td>'+pct(o.gerou,o.cadastros)+'</td><td>'+o.vip+'</td><td>'+pct(o.vip,o.cadastros)+'</td><td>'+brl(o.receita)+'</td></tr>';}).join(''):'<tr><td colspan="7" class="a2-mut">Sem cadastros no período.</td></tr>')+
      '</tbody></table></div><button class="a2-btn" id="a2-exp-orig">Exportar CSV</button></div>';

    /* saúde */
    h+=saudeHtml(S);

    /* SUS */
    h+='<div class="card"><div class="ctitle">Usabilidade (SUS) '+q('sus')+'</div>'+
      (U.n?'<div class="a2-grid">'+kpi('sus',String(U.media).replace('.',','),U.n+' resposta(s)')+'</div><div class="a2-chips2">'+Object.keys(U.faixas||{}).map(function(k){return '<span class="a2-tag">'+esc(k)+': <b>'+U.faixas[k]+'</b></span>';}).join('')+'</div>'+
        '<div class="a2-tw"><table class="a2-t"><thead><tr><th>Data</th><th>Aluno</th><th>Plano</th><th>Nota</th><th>Dias de uso</th><th>Comentário</th></tr></thead><tbody>'+(U.lista||[]).slice(0,30).map(function(s){return '<tr><td>'+dBR(s.data)+'</td><td>'+esc(s.nome)+'</td><td>'+esc(s.plano||'')+'</td><td>'+s.score+'</td><td>'+(s.dias==null?'—':s.dias)+'</td><td>'+esc(s.comentario||'')+'</td></tr>';}).join('')+'</tbody></table></div>'
      :'<p class="a2-mut">Nenhuma resposta ainda. O questionário aparece para o aluno 1 dia depois do 1º treino gerado (até 2 lembretes se ele adiar).</p>')+'</div>';

    /* glossário */
    h+='<div class="card"><details><summary class="ctitle" style="cursor:pointer">Glossário das métricas</summary><dl class="a2-dl">'+Object.keys(DEF).map(function(k){return '<dt>'+esc(DEF[k][0])+'</dt><dd>'+esc(DEF[k][1])+'</dd>';}).join('')+'</dl></details></div>';

    el.innerHTML=h;
    ligarPer(el,renderDashboard);
    var eo=el.querySelector('#a2-exp-orig'); if(eo)eo.onclick=function(){exportarCSV('Origem',[['canal','Canal'],['cadastros','Cadastros'],['perfil','Perfil completo'],['gerou','Gerou treino'],['vip','VIP'],['receita','Receita (R$)']],O,p);};
    ligarSaude(el);
    moverFunil();
    carregarHeartT();
  }catch(e){el.innerHTML=erroHtml(e);}
}

function moverFunil(){
  var ux=document.getElementById('ux-out'); if(!ux)return;
  var card=ux.closest('.card'); var dv=document.getElementById('dashboard-view');
  if(card&&dv&&card.parentNode!==dv){var t=card.querySelector('.ctitle');if(t)t.textContent='Funil por semana de cadastro';card.style.display='';dv.appendChild(card);}
}

function saudeHtml(S){
  var it=[
    ['Contas de teste (fora das métricas)',S.teste,'ok'],
    ['Duplicadas marcadas (fora das métricas)',S.duplicados_marcados,'ok'],
    ['Grupos com mesmo nome ou e-mail a revisar',(S.grupos_dup||[]).length,(S.grupos_dup||[]).length?'warn':'ok'],
    ['Possíveis contas de teste a revisar',(S.suspeitos_teste||[]).length,(S.suspeitos_teste||[]).length?'warn':'ok'],
    ['VIP no app sem assinatura ativa/cortesia',S.vip_sem_assinatura,S.vip_sem_assinatura?'warn':'ok'],
    ['Assinatura ativa com aluno fora do VIP',S.assinatura_sem_vip,S.assinatura_sem_vip?'bad':'ok'],
    ['Cancelamentos sem motivo registrado',S.cancel_sem_motivo,S.cancel_sem_motivo?'warn':'ok'],
    ['Pagamentos sem conta no app',(S.pagos_sem_conta||[]).length,(S.pagos_sem_conta||[]).length?'bad':'ok'],
    ['Cadastros sem origem desde '+dBR(S.inicio_rastreio),S.sem_origem,S.sem_origem?'warn':'ok'],
    ['Cadastros anteriores ao rastreamento',S.sem_origem_antigos,'mut'],
    ['"Link Geral" sem nome próprio ativos',S.links_gerais_ativos,S.links_gerais_ativos?'warn':'ok']
  ];
  var h='<div class="card"><div class="ctitle">Saúde dos dados</div><div class="a2-health">'+it.map(function(i){return '<div class="a2-hi '+i[2]+'"><b>'+int(i[1])+'</b><span>'+esc(i[0])+'</span></div>';}).join('')+'</div>';
  var g=S.grupos_dup||[];
  if(g.length){h+='<div class="a2-sub">Possíveis duplicadas: escolha a conta que fica. As outras saem das métricas (nada é apagado).</div>';
    g.forEach(function(gr,gi){h+='<div class="a2-dup">'+(gr.contas||[]).map(function(c){return '<div class="a2-dupi"><div><b>'+esc(c.nome||'(sem nome)')+'</b> <small>'+esc(c.email||'')+'</small><div class="a2-mut" style="font-size:12px">'+esc((c.plano||'free').toUpperCase())+' · cadastro '+dBR(c.cadastro)+' · '+c.treinos+' treino(s)'+(c.pago?' · já pagou':'')+'</div></div><button class="a2-btn" data-manter="'+gi+'|'+c.id+'">Manter esta</button></div>';}).join('')+'<button class="a2-btn a2-ghost" data-naodup="'+gi+'">Não são a mesma pessoa</button></div>';});}
  var ps=S.pagos_sem_conta||[];
  if(ps.length){h+='<div class="a2-warn" style="margin-top:12px"><b>Pagamento sem conta no app:</b> '+ps.length+' pagamento(s) confirmado(s) na Stripe com e-mail que não existe no app. A pessoa pagou e provavelmente não tem o VIP. Contate e libere o VIP na conta certa.</div>'+ps.map(function(p){return '<div class="a2-dupi"><div><b>'+esc(p.email)+'</b> <small>'+brl(p.valor)+' em '+dBR(p.data)+'</small></div><a class="a2-btn" href="mailto:'+esc(p.email)+'?subject='+encodeURIComponent('Seu VIP no To Be Fitness')+'">Escrever</a></div>';}).join('');}
  var s=S.suspeitos_teste||[];
  if(s.length){h+='<div class="a2-sub">E-mails que parecem de teste:</div>'+s.map(function(c){return '<div class="a2-dupi"><div><b>'+esc(c.nome||'(sem nome)')+'</b> <small>'+esc(c.email||'')+'</small></div><button class="a2-btn" data-teste="'+c.id+'">Marcar como teste</button></div>';}).join('');}
  h+='</div>';
  window.__a2grupos=g;
  return h;
}
function ligarSaude(root){
  root.querySelectorAll('[data-manter]').forEach(function(b){b.onclick=async function(){
    var pr=b.dataset.manter.split('|'),gr=window.__a2grupos[+pr[0]],keep=pr[1];
    var outras=(gr.contas||[]).filter(function(c){return c.id!==keep;});
    var ok=await a2Confirm({titulo:'Marcar duplicadas',texto:'Manter esta conta e marcar '+outras.length+' outra(s) como duplicada(s)? Elas saem das métricas; nenhum dado é apagado e dá para desfazer pela auditoria.',ok:'Marcar'}); if(!ok)return;
    for(var i=0;i<outras.length;i++){try{await PA('mesclar',{id:outras[i].id,principal:keep});}catch(e){alert(e.message);}}
    renderDashboard();
  };});
  root.querySelectorAll('[data-naodup]').forEach(function(b){b.onclick=function(){b.closest('.a2-dup').remove();};});
  root.querySelectorAll('[data-teste]').forEach(function(b){b.onclick=async function(){
    var ok=await a2Confirm({titulo:'Conta de teste',texto:'Marcar esta conta como teste? Ela sai de todas as métricas e da régua de e-mails.',ok:'Marcar como teste'}); if(!ok)return;
    try{await PA('marcar_teste',{id:b.dataset.teste,valor:true});}catch(e){alert(e.message);} renderDashboard();
  };});
}

/* =================== ALUNOS =================== */
var SEG={nunca_acessou:['Nunca acessou','mute','Conferir se o e-mail de confirmação chegou'],sem_treino:['Sem treino','warn','Lembrar de montar o treino (régua D+2)'],vencido:['Treino vencido','bad','Convidar a gerar treino novo (régua vencido)'],vencendo:['Vence em até 7 dias','warn','Avisar o vencimento (régua 3 dias antes)'],inativo_7:['Inativo 7–13 dias','warn','Régua D+7 ou mensagem pessoal'],inativo_14:['Inativo 14–29 dias','bad','Mensagem pessoal'],inativo_30:['Inativo 30+ dias','bad','Mensagem pessoal ou deixar sair']};
var AL={dados:null,carregando:null,view:'todos',seg:'',busca:'',plano:'',origem:'',ocultos:false,ord:'cadastro',dir:-1,pag:1,por:25,sel:{}};
try{var sv=JSON.parse(localStorage.getItem('tos_a2_al')||'null');if(sv){AL.por=sv.por||25;AL.ord=sv.ord||'cadastro';AL.dir=sv.dir||-1;}}catch(e){}
function salvaAL(){try{localStorage.setItem('tos_a2_al',JSON.stringify({por:AL.por,ord:AL.ord,dir:AL.dir}));}catch(e){}}
function valido(a){return !a.admin&&!a.teste&&!a.duplicada_de;}
function emRisco(a){return (a.segmentos||[]).length>0&&!a.bloqueado;}
function emRiscoVip(a){return emRisco(a)&&a.plano==='vip';}
function emRiscoFree(a){return emRisco(a)&&a.plano!=='vip';}
async function carregarAlunos(forcar){
  if(AL.dados&&!forcar)return AL.dados;
  if(AL.carregando)return AL.carregando;
  AL.carregando=PA('alunos').then(function(d){AL.dados=d||[];AL.carregando=null;return AL.dados;},function(e){AL.carregando=null;throw e;});
  return AL.carregando;
}
function filtrar(){
  var b=AL.busca;
  return (AL.dados||[]).filter(function(a){
    if(a.admin)return false;
    if(!AL.ocultos&&!valido(a))return false;
    if(AL.view==='risco'&&!emRiscoVip(a))return false;
if(AL.view==='risco_free'&&!emRiscoFree(a))return false;
    if(AL.view==='ativos'&&!(a.dias_inativo!=null&&a.dias_inativo<=6))return false;
    if(AL.view==='bloqueados'&&!a.bloqueado)return false;
    if(AL.seg&&(a.segmentos||[]).indexOf(AL.seg)<0)return false;
    if(AL.plano&&a.plano!==AL.plano)return false;
    if(AL.origem&&a.origem!==AL.origem)return false;
    if(b&&(String(a.nome||'')+' '+String(a.email||'')).toLowerCase().indexOf(b)<0)return false;
    return true;
  });
}
function ordenar(l){
  var k=AL.ord,d=AL.dir;
  return l.slice().sort(function(x,y){var a=x[k],b=y[k];if(k==='nome'){a=String(a||'').toLowerCase();b=String(b||'').toLowerCase();}
    if(a==null&&b==null)return 0;if(a==null)return 1;if(b==null)return -1;return (a<b?-1:a>b?1:0)*d;});
}
function renderResumo(){
  var el=document.getElementById('adm-summary'); if(!el)return;
  var v=(AL.dados||[]).filter(valido);
  function t(view,n,l,cls,k){return '<div class="al-tile '+cls+'" data-view="'+view+'"><b>'+n+'</b><span>'+l+(k?' '+q(k):'')+'</span></div>';}
  el.innerHTML='<div class="al-tiles">'+
    t('todos',v.length,'Alunos','', '')+
    t('ativos',v.filter(function(a){return a.dias_inativo!=null&&a.dias_inativo<=6;}).length,'Ativos (7 dias)','ok','ativos')+
    t('risco',v.filter(emRiscoVip).length,'VIP em risco','warn','em_risco')+t('risco_free',v.filter(emRiscoFree).length,'Free inativos','mute','em_risco')+
    t('bloqueados',v.filter(function(a){return a.bloqueado;}).length,'Bloqueados','bad','')+'</div>';
  el.querySelectorAll('[data-view]').forEach(function(x){x.onclick=function(e){if(e.target.closest('.a2-q'))return;AL.view=x.dataset.view;AL.seg='';AL.pag=1;if(adminTab!=='alunos'){adminTab='alunos';try{localStorage.setItem('tos_atab','alunos');renderAdminTabs();}catch(_){}switchAdminView('alunos');}renderAlunos();};});
}
async function renderAlunos(){
  var el=document.getElementById('adm-list'); if(!el)return;
  if(!AL.dados){el.innerHTML=loading();try{await carregarAlunos();}catch(e){el.innerHTML=erroHtml(e);return;}}
  renderResumo();
  var origens={};(AL.dados||[]).forEach(function(a){if(a.origem)origens[a.origem]=(origens[a.origem]||0)+1;});
  var segOpts=Object.keys(SEG).map(function(k){return '<option value="'+k+'"'+(AL.seg===k?' selected':'')+'>'+SEG[k][0]+'</option>';}).join('');
  el.innerHTML='<div class="card a2-alc">'+
    '<div class="a2-views">'+[['todos','Todos'],['risco','VIP em risco'],['risco_free','Free inativos'],['ativos','Ativos 7 dias'],['bloqueados','Bloqueados']].map(function(v){return '<button class="a2-chip'+(AL.view===v[0]?' on':'')+'" data-v="'+v[0]+'">'+v[1]+'</button>';}).join('')+'</div>'+
    '<div class="a2-filt"><input type="search" id="a2-busca" class="al-search" placeholder="Buscar por nome ou e-mail" value="'+esc(AL.busca)+'">'+
    '<select id="a2-seg" class="al-search"><option value="">Todos os grupos</option>'+segOpts+'</select>'+
    '<select id="a2-plano" class="al-search"><option value="">Todos os planos</option><option value="free"'+(AL.plano==='free'?' selected':'')+'>Free</option><option value="vip"'+(AL.plano==='vip'?' selected':'')+'>VIP</option></select>'+
    '<select id="a2-orig" class="al-search"><option value="">Todas as origens</option>'+Object.keys(origens).sort().map(function(o){return '<option'+(AL.origem===o?' selected':'')+' value="'+esc(o)+'">'+esc(o)+' ('+origens[o]+')</option>';}).join('')+'</select></div>'+
    '<label class="a2-chk"><input type="checkbox" id="a2-ocultos"'+(AL.ocultos?' checked':'')+'> Mostrar contas de teste e duplicadas</label>'+
    '<div class="a2-bulk" id="a2-bulk"></div><div id="a2-lista"></div></div>';
  el.querySelectorAll('[data-v]').forEach(function(b){b.onclick=function(){AL.view=b.dataset.v;AL.pag=1;renderAlunos();};});
  var tm;el.querySelector('#a2-busca').oninput=function(){var v=this.value;clearTimeout(tm);tm=setTimeout(function(){AL.busca=v.toLowerCase().trim();AL.pag=1;renderLista();},200);};
  el.querySelector('#a2-seg').onchange=function(){AL.seg=this.value;AL.pag=1;renderLista();};
  el.querySelector('#a2-plano').onchange=function(){AL.plano=this.value;AL.pag=1;renderLista();};
  el.querySelector('#a2-orig').onchange=function(){AL.origem=this.value;AL.pag=1;renderLista();};
  el.querySelector('#a2-ocultos').onchange=function(){AL.ocultos=this.checked;AL.pag=1;renderLista();};
  renderLista();
}
function badgeSeg(a){return (a.segmentos||[]).map(function(s){var d=SEG[s];return d?'<span class="al-b '+d[1]+'">'+d[0]+'</span>':'';}).join(' ');}
function renderLista(){
  var box=document.getElementById('a2-lista'); if(!box)return;
  document.querySelectorAll('.a2-views [data-v]').forEach(function(b){b.classList.toggle('on',b.dataset.v===AL.view);});
  var l=ordenar(filtrar()); var tot=l.length; var pags=Math.max(1,Math.ceil(tot/AL.por)); if(AL.pag>pags)AL.pag=pags;
  var pg=l.slice((AL.pag-1)*AL.por,AL.pag*AL.por);
  window.__a2filtrados=l;
  var cols=[['nome','Aluno'],['plano','Plano'],['origem','Origem'],['cadastro','Cadastro'],['dias_inativo','Última atividade'],['vencimento','Vencimento'],['n_treinos','Treinos'],['n_registros','Registros'],['pago_total','Pago'],['ultimo_contato','Último contato']];
  function th(c){var on=AL.ord===c[0];return '<th data-ord="'+c[0]+'" class="a2-sort'+(on?' on':'')+'">'+c[1]+(on?(AL.dir>0?' ▲':' ▼'):'')+'</th>';}
  var risco=AL.view==='risco'||AL.view==='risco_free';
  var h='<div class="a2-cnt"><span>'+tot+' aluno(s)'+(risco?' em risco':'')+'</span><label class="a2-ordm">Ordenar <select id="a2-ordsel">'+cols.map(function(c){return '<option value="'+c[0]+'"'+(AL.ord===c[0]?' selected':'')+'>'+c[1]+'</option>';}).join('')+'</select><button class="a2-btn" id="a2-dir" aria-label="Inverter ordem">'+(AL.dir>0?'▲':'▼')+'</button></label></div><div class="a2-tw"><table class="a2-t a2-al"><thead><tr><th><input type="checkbox" id="a2-all"></th>'+cols.map(th).join('')+'<th>'+(risco?'Ação sugerida':'Situação')+'</th></tr></thead><tbody>';
  if(!pg.length)h+='<tr><td colspan="13" class="a2-mut">Nenhum aluno encontrado.</td></tr>';
  pg.forEach(function(a){
    var ult=a.ultima_atividade?(a.dias_inativo===0?'Hoje':a.dias_inativo===1?'Ontem':'há '+a.dias_inativo+' dias'):'Nunca';
    var tags=(a.teste?'<span class="al-b mute">TESTE</span> ':'')+(a.duplicada_de?'<span class="al-b mute">DUPLICADA</span> ':'')+(a.bloqueado?'<span class="al-b bad">Bloqueado</span> ':'')+(a.nao_receber?'<span class="al-b mute">Sem e-mails</span> ':'');
    var acao=risco?(a.segmentos||[]).map(function(s){return SEG[s]?SEG[s][2]:'';}).filter(Boolean).slice(0,1).join(''):'';
    h+='<tr data-id="'+a.id+'"><td class="a2-c-sel"><input type="checkbox" class="a2-sel" value="'+a.id+'"'+(AL.sel[a.id]?' checked':'')+'></td>'+
      '<td class="a2-c-nome"><button class="a2-btn a2-mais" style="float:right;margin:0 0 0 6px;padding:4px 8px" data-mais="'+a.id+'" aria-label="Ações">⋯</button><b class="a2-nome" data-ficha="'+a.id+'">'+esc(a.nome||'(sem nome)')+'</b><div class="a2-mail">'+esc(a.email||'')+'</div>'+tags+'</td>'+
      '<td data-l="Plano"><span class="al-plan p-'+esc(a.plano)+'">'+esc(String(a.plano||'free').toUpperCase())+'</span>'+(a.assinatura?'<div class="a2-mail">'+esc(a.assinatura)+(a.valor_mensal?' '+brl(a.valor_mensal):'')+'</div>':'')+'</td>'+
      '<td class="a2-sm" data-l="Origem">'+esc(a.origem||'')+'</td><td data-l="Cadastro">'+dBR(a.cadastro)+'</td><td data-l="Última atividade">'+ult+'</td><td data-l="Vencimento">'+dBR(a.vencimento)+'</td><td data-l="Treinos">'+a.n_treinos+'</td><td data-l="Registros">'+a.n_registros+'</td><td data-l="Pago">'+(a.pago_total?brl(a.pago_total):'—')+'</td><td data-l="Último contato">'+(a.ultimo_contato?dBR(a.ultimo_contato):'—')+'</td>'+
      '<td class="a2-c-sit" data-l="'+(risco?'Ação sugerida':'Situação')+'">'+(risco?'<div class="a2-sm">'+esc(acao)+'</div>':'')+badgeSeg(a)+'</td></tr>';
  });
  h+='</tbody></table></div><div class="a2-pag"><span>Por página</span><select id="a2-por">'+[25,50,100].map(function(n){return '<option'+(AL.por===n?' selected':'')+'>'+n+'</option>';}).join('')+'</select>'+
    '<button class="a2-btn" id="a2-prev"'+(AL.pag<=1?' disabled':'')+'>‹</button><span>Página '+AL.pag+' de '+pags+'</span><button class="a2-btn" id="a2-next"'+(AL.pag>=pags?' disabled':'')+'>›</button></div>';
  box.innerHTML=h;
  box.querySelectorAll('[data-ord]').forEach(function(t){t.onclick=function(){if(AL.ord===t.dataset.ord)AL.dir=-AL.dir;else{AL.ord=t.dataset.ord;AL.dir=(t.dataset.ord==='nome'||t.dataset.ord==='vencimento')?1:-1;}salvaAL();renderLista();};});
  box.querySelector('#a2-ordsel').onchange=function(){AL.ord=this.value;salvaAL();renderLista();};
  box.querySelector('#a2-dir').onclick=function(){AL.dir=-AL.dir;salvaAL();renderLista();};
  box.querySelector('#a2-por').onchange=function(){AL.por=+this.value;AL.pag=1;salvaAL();renderLista();};
  box.querySelector('#a2-prev').onclick=function(){AL.pag--;renderLista();};
  box.querySelector('#a2-next').onclick=function(){AL.pag++;renderLista();};
  box.querySelector('#a2-all').onchange=function(){var c=this.checked;pg.forEach(function(a){if(c)AL.sel[a.id]=1;else delete AL.sel[a.id];});renderLista();};
  box.querySelectorAll('.a2-sel').forEach(function(c){c.onchange=function(){if(c.checked)AL.sel[c.value]=1;else delete AL.sel[c.value];renderBulk();};});
  box.querySelectorAll('[data-ficha]').forEach(function(b){b.onclick=function(){if(window.abrirFicha)window.abrirFicha(b.dataset.ficha);};});
  box.querySelectorAll('[data-mais]').forEach(function(b){b.onclick=function(e){e.stopPropagation();menuAcoes(b,b.dataset.mais);};});
  renderBulk();
}
async function excluirAlunos(ids){
  var mapa={}; (AL.dados||[]).forEach(function(a){mapa[a.id]=a;});
  var nomes=ids.map(function(i){var a=mapa[i]||{};return (a.nome||'(sem nome)')+(a.email?' <'+a.email+'>':'');});
  var txt='EXCLUIR DEFINITIVAMENTE '+ids.length+' conta(s)?\n\n'+nomes.slice(0,15).join('\n')+(nomes.length>15?'\n… e mais '+(nomes.length-15):'')+'\n\nIsso apaga login, treinos, cargas, mensagens e histórico do aluno. Não dá para desfazer. Pagamentos continuam registrados.\n\nDigite EXCLUIR para confirmar:';
  var r=prompt(txt); if(r!=='EXCLUIR'){ if(r!==null)alert('Cancelado: texto de confirmação diferente de EXCLUIR.'); return; }
  var ok=0, erros=[];
  for(var k=0;k<ids.length;k++){
    try{ var x=await sb.rpc('admin_excluir_aluno',{p_id:ids[k]}); if(x.error)throw x.error; ok++; }
    catch(e){ erros.push((nomes[k]||ids[k])+': '+((e&&e.message)||e)); }
  }
  AL.sel={}; AL.dados=null;
  alert(ok+' conta(s) excluída(s).'+(erros.length?'\n\nNão excluídas:\n'+erros.join('\n'):''));
  if(window.loadAdmin)window.loadAdmin();
}
function renderBulk(){
  var el=document.getElementById('a2-bulk'); if(!el)return;
  var ids=Object.keys(AL.sel);
  el.innerHTML=(ids.length?'<b>'+ids.length+' selecionado(s)</b> <button class="a2-btn a2-pri" id="a2-bmsg">Mensagem no app</button> <button class="a2-btn" id="a2-blimpa">Limpar seleção</button> <button class="a2-btn" id="a2-bdel" style="color:#e5484d;border-color:#e5484d">Excluir…</button> ':'<span class="a2-mut">Selecione alunos para enviar mensagem em grupo.</span> ')+
    '<button class="a2-btn" id="a2-bcsv">Exportar CSV ('+(window.__a2filtrados||[]).length+')</button>';
  var m=el.querySelector('#a2-bmsg'); if(m)m.onclick=function(){msgGrupo(ids);};
  var lp=el.querySelector('#a2-blimpa'); if(lp)lp.onclick=function(){AL.sel={};renderLista();};
  var bd=el.querySelector('#a2-bdel'); if(bd)bd.onclick=function(){excluirAlunos(ids);};
  el.querySelector('#a2-bcsv').onclick=function(){
    exportarCSV('Alunos',[['nome','Nome'],['email','E-mail'],['plano','Plano'],['assinatura','Assinatura'],['valor_mensal','Valor mensal'],['origem','Origem'],['cadastro','Cadastro'],['ultima_atividade','Última atividade'],['dias_inativo','Dias sem atividade'],['vencimento','Vencimento do treino'],['n_treinos','Treinos gerados'],['n_registros','Dias com registro'],['pago_total','Total pago'],['ultimo_contato','Último contato'],[function(a){return (a.segmentos||[]).map(function(s){return SEG[s]?SEG[s][0]:s;}).join(', ');},'Grupos de risco']],window.__a2filtrados||[],{view:AL.view,seg:AL.seg,plano:AL.plano,origem:AL.origem,busca:AL.busca});
  };
}
async function msgGrupo(ids){
  var al=(AL.dados||[]).filter(function(a){return ids.indexOf(a.id)>=0;});
  var txt=await a2Confirm({titulo:'Mensagem no app para '+al.length+' aluno(s)',html:'<div class="a2-mut" style="font-size:13px">Use {nome} para o primeiro nome. A mensagem aparece no app e chega como notificação para quem ativou.</div>',campo:'Escreva a mensagem',campoObrigatorio:true,ok:'Revisar envio'});
  if(!txt||txt===true)return;
  var ex=String(txt).replace(/\{nome\}/g,primeiroNome(al[0]&&al[0].nome));
  var ok=await a2Confirm({titulo:'Confirmar envio',html:'Enviar para <b>'+al.length+'</b> aluno(s)?<div class="a2-prev">'+esc(ex)+'</div><div class="a2-mut" style="font-size:12px">Exemplo com o 1º aluno da seleção.</div>',ok:'Enviar agora'});
  if(!ok)return;
  var rows=al.map(function(a){return {user_id:a.id,mensagem:String(txt).replace(/\{nome\}/g,primeiroNome(a.nome))};});
  var r=await sb.from('mensagens_admin').insert(rows);
  if(r.error){alert('Erro: '+r.error.message);return;}
  rows.forEach(function(x){sb.functions.invoke('send-push',{body:{target:'user',user_id:x.user_id,title:'Mensagem do Thiago',body:x.mensagem}}).catch(function(){});});
  try{await PA('log',{acao:'mensagem_grupo',alvo:String(rows.length)+' alunos',ids:ids});}catch(e){}
  AL.sel={}; showToast?showToast('Mensagem enviada a '+rows.length+' aluno(s).','✅'):alert('Enviado.');
  carregarAlunos(true).then(renderLista);
}
function menuAcoes(btn,id){
  var a=(AL.dados||[]).find(function(x){return x.id===id;}); if(!a)return;
  var old=document.getElementById('a2-menu'); if(old){var same=old.dataset.id===id;old.remove();if(same)return;}
  var m=document.createElement('div'); m.id='a2-menu'; m.dataset.id=id;
  var nm=String(a.nome||'').replace(/[^A-Za-zÀ-ÿ0-9 ]/g,'');
  var it=[['ficha','Ficha do aluno'],['treino','Ver treino'],['gerar','Gerar treino novo'],['msg','Mensagem no app'],['plano','Alterar plano'],['bloq',a.bloqueado?'Desbloquear':'Bloquear'],['teste',a.teste?'Desmarcar teste':'Marcar como teste'],['dup',a.duplicada_de?'Desmarcar duplicada':'Marcar como duplicada'],['nrec',a.nao_receber?'Voltar a receber e-mails':'Parar e-mails automáticos']];
  m.innerHTML=it.map(function(i){return '<button data-a="'+i[0]+'">'+i[1]+'</button>';}).join('');
  document.body.appendChild(m);
  var r=btn.getBoundingClientRect(); m.style.top=(r.bottom+window.scrollY+4)+'px'; m.style.left=Math.max(8,r.right+window.scrollX-220)+'px';
  m.onclick=async function(e){var b=e.target.closest('button[data-a]');if(!b)return;m.remove();var k=b.dataset.a;
    if(k==='ficha'&&window.abrirFicha)return window.abrirFicha(id);
    if(k==='treino')return verTreinoAluno(id);
    if(k==='gerar')return admGerarNovoDoCard(id);
    if(k==='msg')return openMsgModal(id,nm);
    if(k==='plano')return trocarPlano(a);
    if(k==='bloq')return toggleBloqueado(id,!!a.bloqueado);
    if(k==='teste'){if(!await a2Confirm({titulo:a.teste?'Desmarcar teste':'Conta de teste',texto:a.teste?'Voltar a contar esta conta nas métricas?':'Marcar '+(a.nome||'esta conta')+' como teste? Sai das métricas e da régua.',ok:'Confirmar'}))return;await PA('marcar_teste',{id:id,valor:!a.teste});}
    if(k==='dup'){
      if(a.duplicada_de){if(!await a2Confirm({titulo:'Desmarcar duplicada',texto:'Voltar a contar esta conta nas métricas?'}))return;await PA('mesclar',{id:id,principal:''});}
      else{var em=await a2Confirm({titulo:'Marcar como duplicada',html:'Informe o <b>e-mail da conta principal</b> (a que fica). Esta conta sai das métricas; nada é apagado.',campo:'e-mail da conta principal',campoObrigatorio:true,ok:'Marcar'});if(!em||em===true)return;
        var pr=(AL.dados||[]).find(function(x){return String(x.email||'').toLowerCase()===String(em).toLowerCase()&&x.id!==id;});if(!pr){alert('Não encontrei outra conta com esse e-mail.');return;}await PA('mesclar',{id:id,principal:pr.id});}
    }
    if(k==='nrec'){if(!await a2Confirm({titulo:'E-mails automáticos',texto:a.nao_receber?'Voltar a enviar os e-mails da régua para este aluno?':'Parar de enviar os e-mails automáticos da régua para este aluno?'}))return;await PA('nao_receber',{id:id,valor:!a.nao_receber});}
    await carregarAlunos(true); renderResumo(); renderLista();
  };
  setTimeout(function(){document.addEventListener('click',function f(ev){if(!m.contains(ev.target)){m.remove();document.removeEventListener('click',f);}});},0);
}
async function trocarPlano(a){
  var atual=a.plano||'free', novo=atual==='vip'?'free':'vip';
  var ok=await a2Confirm({titulo:'Alterar plano',html:'Mudar <b>'+esc(a.nome||'aluno')+'</b> de <b>'+atual.toUpperCase()+'</b> para <b>'+novo.toUpperCase()+'</b>?'+(novo==='vip'?'<div class="a2-mut" style="font-size:13px;margin-top:6px">Isso libera o VIP sem cobrança (cortesia). Para quem pagou e não recebeu o acesso, confira antes a aba Pagamentos.</div>':'<div class="a2-mut" style="font-size:13px;margin-top:6px">Isso NÃO cancela a assinatura na Stripe. Se o aluno paga, cancele também na Stripe.</div>'),ok:'Alterar para '+novo.toUpperCase(),perigo:novo==='free'});
  if(!ok)return;
  var r=await sb.from('profiles').update({plano_treino:novo}).eq('id',a.id);
  if(r.error){alert('Erro: '+r.error.message);return;}
  try{await PA('log',{acao:'alterar_plano',alvo:a.id,de:atual,para:novo});}catch(e){}
  await carregarAlunos(true); renderResumo(); renderLista();
}

/* confirmações nas ações destrutivas antigas */
window.toggleBloqueado=async function(id,current){
  var a=(AL.dados||[]).find(function(x){return x.id===id;})||{};
  var ok=await a2Confirm({titulo:current?'Desbloquear aluno':'Bloquear aluno',texto:current?'Desbloquear '+(a.nome||'este aluno')+'? Ele volta a acessar o app.':'Bloquear '+(a.nome||'este aluno')+'? Ele perde o acesso ao app até ser desbloqueado. A assinatura na Stripe não é cancelada.',ok:current?'Desbloquear':'Bloquear',perigo:!current});
  if(!ok)return;
  var r=await sb.from('profiles').update({bloqueado:!current}).eq('id',id);
  if(r.error){alert('Erro: '+r.error.message);return;}
  try{await PA('log',{acao:current?'desbloquear':'bloquear',alvo:id});}catch(e){}
  await carregarAlunos(true); renderResumo(); renderLista();
};
window.setPlanoTreino=async function(id,value,anterior,el){
  if(value===(anterior||''))return;
  var a=(AL.dados||[]).find(function(x){return x.id===id;})||{id:id,nome:'',plano:anterior};
  if(el)el.value=anterior||'';
  if(value==='vip'||value==='free'){a=Object.assign({},a,{plano:value==='vip'?'free':'vip'});return trocarPlano(a);}
};
var _ger=window.adminGerarNovoTreino;
window.adminGerarNovoTreino=async function(){
  var nome=(window.adminAlunoProfile&&adminAlunoProfile.nome)||'este aluno';
  var ok=await a2Confirm({titulo:'Gerar treino novo',texto:'Gerar um treino totalmente novo para '+nome+'? Ele substitui o treino atual em exibição e não conta nos créditos do aluno. Leva cerca de 1 minuto.',ok:'Gerar treino'});
  if(!ok)return;
  var c=window.confirm; window.confirm=function(){return true;};
  try{return await _ger.apply(this,arguments);}finally{window.confirm=c;}
};

/* =================== CHAT / SUPORTE =================== */
var CH={status:'aberta',assunto:'',busca:'',dados:null,resp:null};
var ASS={erro_treino:'Erro ao gerar treino',vip_pagamento:'VIP / pagamento',cancelamento:'Cancelamento',outro:'Outro'};
async function renderChat(){
  var el=document.getElementById('chat-list'); if(!el)return;
  el.innerHTML=loading();
  try{
    var rs=await Promise.all([PA('suporte'),CH.resp?Promise.resolve(CH.resp):PA('respostas')]);
    CH.dados=rs[0]||[];CH.resp=rs[1]||[];
    desenharChat();
  }catch(e){el.innerHTML=erroHtml(e);}
}
function horasDesde(s){return (Date.now()-new Date(s).getTime())/3600e3;}
function desenharChat(){
  var el=document.getElementById('chat-list'); if(!el)return;
  var d=CH.dados||[];
  var cnt={aberta:0,respondida:0,resolvida:0},atras=0;
  d.forEach(function(m){cnt[m.status]=(cnt[m.status]||0)+1;if(m.status==='aberta'&&horasDesde(m.created_at)>24)atras++;});
  var lst=d.filter(function(m){
    if(CH.status&&m.status!==CH.status)return false;
    if(CH.assunto&&m.assunto!==CH.assunto)return false;
    if(CH.busca&&(String(m.nome||'')+' '+m.email+' '+m.titulo+' '+m.mensagem).toLowerCase().indexOf(CH.busca)<0)return false;
    return true;
  }).sort(function(a,b){return CH.status==='aberta'?new Date(a.created_at)-new Date(b.created_at):new Date(b.created_at)-new Date(a.created_at);});
  var t30=Date.now()-30*864e5,t60=Date.now()-60*864e5,rev={};
  d.forEach(function(m){var t=new Date(m.created_at).getTime();var k=m.assunto||'outro';rev[k]=rev[k]||[0,0];if(t>=t30)rev[k][0]++;else if(t>=t60)rev[k][1]++;});
  var h='<div class="card"><div class="ctitle">Suporte '+q('sla')+'</div><div class="a2-grid">'+
    '<div class="a2-kpi"><div class="a2-kl">Abertas</div><div class="a2-kv">'+cnt.aberta+'</div></div>'+
    '<div class="a2-kpi'+(atras?' a2-alert':'')+'"><div class="a2-kl">Atrasadas (+24h)</div><div class="a2-kv">'+atras+'</div></div>'+
    '<div class="a2-kpi"><div class="a2-kl">Respondidas</div><div class="a2-kv">'+cnt.respondida+'</div></div>'+
    '<div class="a2-kpi"><div class="a2-kl">Resolvidas</div><div class="a2-kv">'+cnt.resolvida+'</div></div></div>'+
    '<div class="a2-views">'+[['aberta','Abertas'],['respondida','Respondidas'],['resolvida','Resolvidas'],['','Todas']].map(function(s){return '<button class="a2-chip'+(CH.status===s[0]?' on':'')+'" data-st="'+s[0]+'">'+s[1]+'</button>';}).join('')+'</div>'+
    '<div class="a2-filt"><input type="search" id="ch-busca" class="al-search" placeholder="Buscar por aluno ou texto" value="'+esc(CH.busca)+'"><select id="ch-ass" class="al-search"><option value="">Todos os assuntos</option>'+Object.keys(ASS).map(function(k){return '<option value="'+k+'"'+(CH.assunto===k?' selected':'')+'>'+ASS[k]+'</option>';}).join('')+'</select></div></div>';
  if(!lst.length)h+='<div class="card a2-mut">Nenhuma mensagem neste filtro.</div>';
  lst.forEach(function(m){
    var hrs=horasDesde(m.created_at),late=m.status==='aberta'&&hrs>24;
    h+='<div class="card a2-tk'+(late?' a2-late':'')+'" data-tk="'+m.id+'"><div class="a2-tkh"><div><b>'+esc(m.nome||m.email||'Aluno')+'</b> <span class="al-plan p-'+esc(m.plano||'free')+'">'+esc(String(m.plano||'free').toUpperCase())+'</span>'+(m.teste?' <span class="al-b mute">TESTE</span>':'')+'</div>'+
      '<div class="a2-sm">'+dhBR(m.created_at)+' · '+(hrs<1?'agora':hrs<48?Math.round(hrs)+'h':Math.round(hrs/24)+' dias')+(late?' · <b style="color:var(--err)">ATRASADA</b>':'')+'</div></div>'+
      '<div class="a2-tkm">'+(m.titulo?'<b>'+esc(m.titulo)+'</b><br>':'')+esc(m.mensagem)+'</div>'+
      '<div class="a2-tkctx">'+m.treinos+' treino(s) · '+m.registros+' dia(s) com registro · última atividade '+dBR(m.ultima_atividade)+' · '+(m.assinatura?esc(m.assinatura):'sem assinatura')+' · '+m.pagamentos+' pagamento(s) <a href="#" data-ficha="'+m.user_id+'">ver ficha</a></div>'+
      '<div class="a2-tkf"><label>Assunto <select data-ass="'+m.id+'">'+Object.keys(ASS).map(function(k){return '<option value="'+k+'"'+(m.assunto===k?' selected':'')+'>'+ASS[k]+'</option>';}).join('')+'</select></label>'+
      '<span class="al-b '+(m.status==='aberta'?'warn':m.status==='respondida'?'ok':'mute')+'">'+esc(m.status)+'</span>'+(m.respondido_em?' <span class="a2-sm">respondida em '+dhBR(m.respondido_em)+'</span>':'')+'</div>'+
      '<div class="a2-tkr" id="tkr-'+m.id+'" style="display:none"></div>'+
      '<div class="a2-tka"><button class="a2-btn a2-pri" data-resp="'+m.id+'">Responder</button>'+
      (m.status!=='resolvida'?'<button class="a2-btn" data-stt="resolvida|'+m.id+'">Resolver</button>':'<button class="a2-btn" data-stt="aberta|'+m.id+'">Reabrir</button>')+
      (m.status==='aberta'?'<button class="a2-btn a2-ghost" data-stt="respondida|'+m.id+'">Já respondi por fora</button>':'')+'</div></div>';
  });
  h+='<div class="card"><div class="ctitle">Revisão mensal de assuntos</div><div class="a2-tw"><table class="a2-t"><thead><tr><th>Assunto</th><th>Últimos 30 dias</th><th>30 dias anteriores</th></tr></thead><tbody>'+Object.keys(ASS).map(function(k){var r=rev[k]||[0,0];return '<tr><td>'+ASS[k]+'</td><td>'+r[0]+'</td><td>'+r[1]+'</td></tr>';}).join('')+'</tbody></table></div><div class="a2-note">Se um assunto cresce, vire a resposta pronta em correção no app ou em texto de ajuda.</div></div>';
  el.innerHTML=h;
  el.querySelectorAll('[data-st]').forEach(function(b){b.onclick=function(){CH.status=b.dataset.st;desenharChat();};});
  var tm;el.querySelector('#ch-busca').oninput=function(){var v=this.value;clearTimeout(tm);tm=setTimeout(function(){CH.busca=v.toLowerCase().trim();desenharChat();},250);};
  el.querySelector('#ch-ass').onchange=function(){CH.assunto=this.value;desenharChat();};
  el.querySelectorAll('[data-ficha]').forEach(function(a){a.onclick=function(e){e.preventDefault();if(window.abrirFicha)window.abrirFicha(a.dataset.ficha);};});
  el.querySelectorAll('[data-ass]').forEach(function(s){s.onchange=async function(){var m=CH.dados.find(function(x){return String(x.id)===s.dataset.ass;});try{await PA('suporte_status',{id:m.id,status:m.status,assunto:s.value});m.assunto=s.value;}catch(e){alert(e.message);}};});
  el.querySelectorAll('[data-stt]').forEach(function(b){b.onclick=async function(){var p=b.dataset.stt.split('|');var m=CH.dados.find(function(x){return String(x.id)===p[1];});
    if(p[0]==='resolvida'&&!await a2Confirm({titulo:'Resolver',texto:'Marcar esta mensagem como resolvida?',ok:'Resolver'}))return;
    try{await PA('suporte_status',{id:m.id,status:p[0],assunto:m.assunto});}catch(e){alert(e.message);return;}renderChat();};});
  el.querySelectorAll('[data-resp]').forEach(function(b){b.onclick=function(){abrirResposta(b.dataset.resp);};});
}
function preencher(t,m){
  var st=m.pagamentos>0?'encontrei '+m.pagamentos+' pagamento(s) confirmado(s) no seu e-mail'+(m.assinatura?' (assinatura '+m.assinatura+')':''):'[CONFIRA O PAGAMENTO ANTES DE ENVIAR]';
  return String(t||'').replace(/\{nome\}/g,primeiroNome(m.nome)).replace(/\{status_pagamento\}/g,st);
}
function abrirResposta(id){
  var m=CH.dados.find(function(x){return String(x.id)===String(id);}); var box=document.getElementById('tkr-'+id); if(!m||!box)return;
  if(box.style.display!=='none'){box.style.display='none';return;}
  var sug=m.assunto==='erro_treino'?0:m.assunto==='vip_pagamento'?1:-1;
  box.innerHTML='<label class="a2-sm">Resposta pronta <select class="al-search" id="rp-'+id+'"><option value="">Escrever do zero</option>'+(CH.resp||[]).map(function(r,i){return '<option value="'+i+'">'+esc(r.titulo)+'</option>';}).join('')+'</select></label>'+
    '<div class="a2-warn" id="rpw-'+id+'" style="display:none"></div><textarea class="a2-in" id="rpt-'+id+'" rows="6" placeholder="Escreva a resposta"></textarea>'+
    '<div class="a2-sm">Vai como mensagem no app (com notificação). Para responder por e-mail: <a href="mailto:'+esc(m.email||'')+'">'+esc(m.email||'')+'</a></div>'+
    '<button class="a2-btn a2-pri" id="rps-'+id+'">Enviar resposta</button>';
  box.style.display='';
  var sel=box.querySelector('#rp-'+id),ta=box.querySelector('#rpt-'+id),w=box.querySelector('#rpw-'+id);
  sel.onchange=function(){var r=CH.resp[+sel.value];if(!r){w.style.display='none';return;}ta.value=preencher(r.texto,m);w.innerHTML='<b>Quando não usar:</b> '+esc(r.quando_nao_usar||'');w.style.display=r.quando_nao_usar?'':'none';};
  if(sug>=0&&CH.resp[sug]){sel.value=String(sug);sel.onchange();}
  box.querySelector('#rps-'+id).onclick=async function(){
    var t=(ta.value||'').trim(); if(!t){alert('Escreva a resposta.');return;}
    if(/\[CONFIRA/.test(t)){alert('Troque o trecho [CONFIRA O PAGAMENTO...] antes de enviar.');return;}
    if(!await a2Confirm({titulo:'Enviar resposta',html:'Enviar para <b>'+esc(m.nome||'o aluno')+'</b>?<div class="a2-prev">'+esc(t)+'</div>',ok:'Enviar'}))return;
    var r=await sb.from('mensagens_admin').insert({user_id:m.user_id,mensagem:t});
    if(r.error){alert('Erro: '+r.error.message);return;}
    sb.functions.invoke('send-push',{body:{target:'user',user_id:m.user_id,title:'Resposta do suporte',body:t.slice(0,140)}}).catch(function(){});
    try{await PA('suporte_status',{id:m.id,status:'respondida',assunto:m.assunto});}catch(e){}
    renderChat();
  };
}

/* =================== PLANOS =================== */
async function renderPlanos(){
  var el=document.getElementById('planos-list'); if(!el)return;
  el.innerHTML=loading();
  try{
    var r=await sb.from('planos').select('*').order('preco',{ascending:true}); if(r.error)throw r.error;
    var ps=r.data||[],ativos=ps.filter(function(p){return !p.arquivado;}),arq=ps.filter(function(p){return p.arquivado;});
    var fit=await sb.from('profiles').select('id',{count:'exact',head:true}).eq('plano_treino','fit');
    function lin(l,f){return '<tr><td>'+l+'</td>'+ativos.map(function(p){return '<td>'+f(p)+'</td>';}).join('')+'</tr>';}
    var h='<div class="card"><div class="ctitle">Planos ativos</div><div class="a2-tw"><table class="a2-t a2-pl"><thead><tr><th></th>'+ativos.map(function(p){return '<th>'+esc(p.nome)+'</th>';}).join('')+'</tr></thead><tbody>'+
      lin('Preço',function(p){return n0(p.preco)>0?brl(p.preco)+' / mês':'Grátis';})+
      lin('Treinos gerados',function(p){return p.treinos_max+' a cada '+p.treinos_periodo_dias+' dias';})+
      lin('Ajustes no treino',function(p){return n0(p.alteracoes_max)>0?p.alteracoes_max+' a cada '+p.alteracoes_periodo_dias+' dias':'Não';})+
      '</tbody></table></div><div class="a2-note">Os limites são lidos pelo app e pela função de geração. Alteração de limite ou preço é feita no banco; a Stripe guarda o preço cobrado de cada assinante.</div></div>';
    if(arq.length)h+='<div class="card"><div class="ctitle">Arquivados</div>'+arq.map(function(p){return '<div class="a2-sm">'+esc(p.nome)+' ('+(n0(p.preco)>0?brl(p.preco):'grátis')+') · arquivado, não aparece para venda.</div>';}).join('')+(fit.count?'<div class="a2-warn" style="margin-top:8px">'+fit.count+' aluno(s) ainda estão no plano Fit. Mude para Free ou VIP na aba Alunos.</div>':'<div class="a2-sm">Nenhum aluno no plano Fit.</div>')+'</div>';
    el.innerHTML=h;
  }catch(e){el.innerHTML=erroHtml(e);}
}

/* =================== PAGAMENTOS: cabeçalho =================== */
async function renderPagHdr(){
  var pv=document.getElementById('pag-view'); if(!pv)return;
  var hd=document.getElementById('a2-paghdr');
  if(!hd){hd=document.createElement('div');hd.id='a2-paghdr';pv.parentNode.insertBefore(hd,pv);}
  hd.style.display='';hd.innerHTML=loading();
  try{
    var rs=await Promise.all([PA('negocio',perParams()),PA('precos'),PA('cancelamentos')]);
    var K=rs[0].periodo_kpis||{},A=rs[0].acumulado||{},P=rs[1]||[],C=rs[2]||[];
    var h='<div class="card"><div class="ctitle">Receita e assinaturas</div><div class="a2-grid">'+
      kpi('mrr',brl(K.mrr),int(K.pagantes_ativos)+' assinatura(s) paga(s)')+
      kpi('receita',brl(K.receita),dBR(rs[0].periodo.ini)+' a '+dBR(rs[0].periodo.fim))+
      kpi('vip_plano',int(A.vip_plano),int(A.cortesia)+' cortesia(s)')+
      '<div class="a2-kpi"><div class="a2-kl">Cancelamentos '+q('churn')+'</div><div class="a2-kv">'+int(K.cancelamentos)+'</div><div class="a2-ks">no período</div></div>'+'</div>'+
      '<div class="a2-note">MRR é o valor mensal das assinaturas pagas ativas. Receita é o que de fato entrou no período. Os dois só coincidem quando todo mundo renova no mesmo mês e ninguém entra ou sai.</div></div>';
    h+='<div class="card"><div class="ctitle">Preço por aluno (anunciado × cobrado)</div><div class="a2-tw"><table class="a2-t"><thead><tr><th>Aluno</th><th>Status</th><th>Cobrado / mês</th><th>Observação</th></tr></thead><tbody>'+
      P.map(function(x){return '<tr><td><b>'+esc(x.nome||'')+'</b><div class="a2-mail">'+esc(x.email||'')+'</div></td><td>'+esc(x.status)+'</td><td>'+brl(x.valor)+'</td><td class="a2-sm">'+esc(x.obs)+'</td></tr>';}).join('')+
      '</tbody></table></div><div class="a2-note">Preço de tabela hoje: R$ 29,90/mês.</div><button class="a2-btn" id="a2-exp-precos">Exportar CSV</button></div>';
    h+='<div class="card"><div class="ctitle">Cancelamentos e motivos</div>'+(C.length?'<div class="a2-tw"><table class="a2-t"><thead><tr><th>Data</th><th>Aluno</th><th>Valor</th><th>Motivo</th><th>Canal</th></tr></thead><tbody>'+C.map(function(c){return '<tr><td>'+dBR(c.data)+'</td><td>'+esc(c.nome||c.email||'')+'</td><td>'+brl(c.valor)+'</td><td>'+esc(c.motivo)+'</td><td>'+esc(c.canal)+'</td></tr>';}).join('')+'</tbody></table></div>':'<p class="a2-mut">Nenhum cancelamento.</p>')+
      '<div class="a2-note">Desde esta versão, o aluno informa o motivo antes de abrir a tela de cancelamento da Stripe.</div></div>';
    h+='<div id="a2-rec"></div>';
    hd.innerHTML=h;
    renderRecuperacao();
    hd.querySelector('#a2-exp-precos').onclick=function(){exportarCSV('Precos por aluno',[['nome','Nome'],['email','E-mail'],['status','Status'],['valor','Valor mensal'],['obs','Observação']],P);};
  }catch(e){hd.innerHTML=erroHtml(e);}
}


/* =================== RECUPERAÇÃO AUTOMÁTICA =================== */
var REC={filtro:'abertos',testes:false,dados:null};
var RST={aguardando:['Aguardando','warn'],em_regua:['Em régua','warn'],recuperado:['Recuperado','ok'],encerrado:['Encerrado sem conversão','mute'],nao_identificado:['Não identificado','bad'],erro:['Erro','bad'],cancelado:['Cancelado','mute']};
var RTP={abandono:'Abandono',recusa:'Recusa',recorrente:'Recorrente',radar:'Bloqueio Radar',bloqueio_radar:'Bloqueio Radar',disputa:'Disputa',fraude:'Alerta de fraude'};
RST.anterior=['Aberto (anterior à régua)','bad'];
async function renderRecuperacao(){
  var el=document.getElementById('a2-rec'); if(!el)return;
  el.innerHTML=loading();
  try{REC.dados=await PA('recuperacao',perParams());desenharRec();}catch(e){el.innerHTML=erroHtml(e);}
}
function desenharRec(){
  var el=document.getElementById('a2-rec'); if(!el||!REC.dados)return;
  var S=REC.dados.resumo||{},E=REC.dados.eventos_erro||[];
  /* Uma lista só: casos da régua automática + problemas registrados antes dela (tabela pagamentos). Os mesmos números alimentam o card e o filtro. */
  var C=(REC.dados.casos||[]).concat((REC.dados.anteriores||[]).map(function(x){return {id:null,anterior:true,tipo:x.tipo,status:x.status==='recuperado'?'recuperado':'anterior',teste:!!x.teste,nome:x.nome,email:x.email,valor:x.valor,motivo:(x.motivo||'')+(x.tentativas>1?' · '+x.tentativas+' tentativas':''),aberto_em:x.aberto_em,recuperado_em:x.recuperado_em,lista:[]};})).sort(function(a,b){return String(b.aberto_em).localeCompare(String(a.aberto_em));});
  var abertos={aguardando:1,em_regua:1,nao_identificado:1,erro:1,anterior:1};
  var naPer=function(c){var d=String(c.recuperado_em||'').slice(0,10),pp=perParams();return d&&(!pp.ini||d>=pp.ini)&&(!pp.fim||d<=pp.fim);};
  var l=C.filter(function(c){if(!REC.testes&&c.teste)return false;if(REC.filtro==='abertos')return abertos[c.status];if(REC.filtro==='recuperados')return c.status==='recuperado'&&naPer(c);if(REC.filtro==='hoje')return String(c.aberto_em).slice(0,10)===hoje();return true;});
  var h='<div class="card"><div class="ctitle">Recuperação automática de pagamentos</div><div class="a2-grid">'+
    '<div class="a2-kpi"><div class="a2-kl">Casos abertos</div><div class="a2-kv">'+int(S.abertos)+'</div><div class="a2-ks">'+int(S.abertos_regua)+' na régua · '+int(S.abertos_anteriores)+' anterior(es) à régua'+(S.abertos_teste?' · +'+int(S.abertos_teste)+' de conta de teste fora da conta':'')+' · '+int(S.abertos_hoje)+' hoje</div></div>'+
    '<div class="a2-kpi"><div class="a2-kl">Recuperados no período</div><div class="a2-kv">'+int(S.recuperados)+'</div><div class="a2-ks">'+brl(S.valor_recuperado)+' recuperados</div></div>'+
    '<div class="a2-kpi"><div class="a2-kl">Tempo até recuperar</div><div class="a2-kv">'+(S.tempo_medio_h==null?'—':(Number(S.tempo_medio_h)<1?'menos de 1 h':String(S.tempo_medio_h).replace('.',',')+' h'))+'</div><div class="a2-ks">média no período</div></div>'+
    '<div class="a2-kpi'+(S.eventos_erro?' a2-alert':'')+'"><div class="a2-kl">Eventos com erro</div><div class="a2-kv">'+int(S.eventos_erro)+'</div><div class="a2-ks">último evento: '+(S.ultimo_evento?dhBR(S.ultimo_evento):'nenhum ainda')+'</div></div></div>'+
    '<div class="a2-note">Abandono: e-mail 1 cerca de 15 a 20 min depois de um checkout sem pagamento. Recusa: na hora. Depois, lembretes com 24h e 72h, só entre 8h e 21h. A régua para sozinha quando o pagamento é confirmado, a assinatura é encerrada ou a pessoa pede para não receber.</div>'+
    '<div class="a2-views">'+[['abertos','Abertos'],['hoje','Abertos hoje'],['recuperados','Recuperados'],['todos','Todos']].map(function(f){return '<button class="a2-chip'+(REC.filtro===f[0]?' on':'')+'" data-rf="'+f[0]+'">'+f[1]+'</button>';}).join('')+'</div>'+
    '<label class="a2-chk"><input type="checkbox" id="a2-rect"'+(REC.testes?' checked':'')+'> Mostrar casos de homologação</label>';
  if(E.length)h+='<div class="a2-warn">'+E.length+' evento(s) do Stripe com erro de processamento. '+E.map(function(e){return '<div style="margin-top:6px"><code>'+esc(e.tipo)+'</code> '+dhBR(e.em)+' <button class="a2-btn" data-repro="'+esc(e.id)+'">Reprocessar</button><div class="a2-sm">'+esc(String(e.erro||'').slice(0,160))+'</div></div>';}).join('')+'</div>';
  h+='<div class="a2-tw"><table class="a2-t a2-rec"><thead><tr><th>Aberto em</th><th>Aluno</th><th>Tipo</th><th>Valor</th><th>Status</th><th>E-mails</th><th></th></tr></thead><tbody>';
  if(!l.length)h+='<tr><td colspan="7" class="a2-mut">Nenhum caso neste filtro.</td></tr>';
  l.forEach(function(c){
    var st=RST[c.status]||[c.status,'mute'];
    var env=(c.lista||[]).map(function(e){return 'E'+e.n+' '+dhBR(e.em)+' · '+esc(e.status)+(e.erro?' ('+esc(String(e.erro).slice(0,60))+')':'');}).join('<br>');
    var dur=c.recuperado_em?Math.round((new Date(c.recuperado_em)-new Date(c.aberto_em))/36e5*10)/10:null;
    h+='<tr><td data-l="Aberto em">'+dhBR(c.aberto_em)+'</td><td data-l="Aluno"><b>'+esc(c.nome||'(sem nome)')+'</b>'+(c.teste?' <span class="al-b mute">HOMOLOGAÇÃO</span>':'')+'<div class="a2-mail">'+esc(c.email||'sem e-mail')+'</div></td>'+
      '<td data-l="Tipo">'+esc(RTP[c.tipo]||c.tipo)+(c.motivo?'<div class="a2-sm">'+esc(String(c.motivo).slice(0,90))+'</div>':'')+'</td><td data-l="Valor">'+(c.valor?brl(c.valor):'—')+'</td>'+
      '<td data-l="Status"><span class="al-b '+st[1]+'">'+st[0]+'</span>'+(dur!=null?'<div class="a2-sm">em '+String(dur).replace('.',',')+' h</div>':'')+(c.proximo&&c.status==='em_regua'?'<div class="a2-sm">próximo: '+dhBR(c.proximo)+'</div>':'')+(c.obs&&(c.status==='nao_identificado'||c.status==='erro')?'<div class="a2-sm">'+esc(c.obs)+'</div><div class="a2-sm">Stripe: '+esc(c.stripe_ref||'')+' '+esc(c.stripe_customer||'')+'</div>':'')+'</td>'+
      '<td data-l="E-mails" class="a2-sm">'+(env||(c.anterior?'registrado antes da régua automática (06/12)':'—'))+'</td><td>'+(abertos[c.status]&&c.id?'<button class="a2-btn a2-ghost" data-renc="'+c.id+'">Encerrar</button>':'')+'</td></tr>';
  });
  h+='</tbody></table></div></div>';
  el.innerHTML=h;
  el.querySelectorAll('[data-rf]').forEach(function(b){b.onclick=function(){REC.filtro=b.dataset.rf;desenharRec();};});
  el.querySelector('#a2-rect').onchange=function(){REC.testes=this.checked;desenharRec();};
  el.querySelectorAll('[data-renc]').forEach(function(b){b.onclick=async function(){if(!await a2Confirm({titulo:'Encerrar caso',texto:'Encerrar este caso? Os lembretes pendentes não serão enviados.',ok:'Encerrar'}))return;var r=await sb.functions.invoke('recuperacao',{body:{acao:'encerrar',caso_id:b.dataset.renc}});if(r.error)alert(r.error.message);renderRecuperacao();};});
  el.querySelectorAll('[data-repro]').forEach(function(b){b.onclick=async function(){if(!await a2Confirm({titulo:'Reprocessar evento',texto:'Buscar o evento de novo no Stripe e processar a recuperação? Não duplica casos nem e-mails já enviados.',ok:'Reprocessar'}))return;var r=await sb.functions.invoke('recuperacao',{body:{acao:'reprocessar',event_id:b.dataset.repro}});alert(r.error?r.error.message:'Reprocessado.');renderRecuperacao();};});
}

/* =================== DISPAROS: régua =================== */
var SEGN={sem_treino_d2:'2 dias após o cadastro sem treino gerado',inativo_7:'7 dias sem atividade',vence_em_3:'Treino vence em 3 dias',vencido_7:'Treino vencido há 7 dias'};
async function renderRegua(){
  var dv=document.getElementById('disparo-view'); if(!dv)return;
  var bx=document.getElementById('a2-regua');
  if(!bx){bx=document.createElement('div');bx.id='a2-regua';dv.insertBefore(bx,dv.firstChild);}
  bx.innerHTML=loading();
  try{
    var R=await PA('regua'); var st={};(R.stats||[]).forEach(function(s){st[s.regra]=s;});
    var h='<div class="card"><div class="ctitle">Régua de reativação (automática)</div><div class="a2-note">Roda todo dia às 19h (Brasília). Cada aluno recebe no máximo 2 mensagens por semana; a régua para sozinha quando ele volta a treinar, vira VIP ou pede para não receber. Todo e-mail tem link de descadastro. Contas de teste e duplicadas ficam de fora.</div>';
    (R.regras||[]).forEach(function(r){var s=st[r.chave]||{enviados:0,erros:0,reativados:0};
      h+='<div class="a2-rg"><div class="a2-rgh"><div><b>'+esc(r.nome)+'</b><div class="a2-sm">'+esc(SEGN[r.segmento]||r.segmento)+' · '+esc(r.canal)+' · '+r.hora+'h</div></div><span class="al-b '+(r.ativo?'ok':'mute')+'">'+(r.ativo?'Ativa':'Pausada')+'</span></div>'+
        '<div class="a2-sm">Enviados: <b>'+s.enviados+'</b> · erros: <b>'+s.erros+'</b> · voltaram em até 7 dias: <b>'+s.reativados+'</b> ('+pct(s.reativados,s.enviados)+')</div>'+
        '<div class="a2-tka"><button class="a2-btn" data-rged="'+esc(r.chave)+'">Ver e editar texto</button><button class="a2-btn '+(r.ativo?'a2-ghost':'a2-pri')+'" data-rgtg="'+esc(r.chave)+'">'+(r.ativo?'Pausar':'Ativar')+'</button></div><div id="rge-'+esc(r.chave)+'" style="display:none"></div></div>';});
    h+='<details style="margin-top:10px"><summary class="a2-sm" style="cursor:pointer">Histórico de envios ('+(R.historico||[]).length+')</summary><div class="a2-tw"><table class="a2-t"><thead><tr><th>Quando</th><th>Aluno</th><th>Regra</th><th>Canal</th><th>Status</th></tr></thead><tbody>'+
      ((R.historico||[]).length?R.historico.map(function(e){return '<tr><td>'+dhBR(e.enviado_em)+'</td><td>'+esc(e.nome||'')+'</td><td>'+esc(e.regra)+'</td><td>'+esc(e.canal)+'</td><td>'+esc(e.status)+(e.detalhe?' <span class="a2-sm">'+esc(e.detalhe)+'</span>':'')+'</td></tr>';}).join(''):'<tr><td colspan="5" class="a2-mut">Nenhum envio ainda.</td></tr>')+'</tbody></table></div></details></div>';
    bx.innerHTML=h;
    bx.querySelectorAll('[data-rgtg]').forEach(function(b){b.onclick=async function(){var r=R.regras.find(function(x){return x.chave===b.dataset.rgtg;});
      if(!await a2Confirm({titulo:r.ativo?'Pausar regra':'Ativar regra',texto:(r.ativo?'Pausar':'Ativar')+' "'+r.nome+'"?'+(r.ativo?'':' Os envios começam no próximo horário (19h) para quem estiver nesse grupo.'),ok:r.ativo?'Pausar':'Ativar'}))return;
      try{await PA('regua_salvar',{chave:r.chave,ativo:!r.ativo});}catch(e){alert(e.message);}renderRegua();};});
    bx.querySelectorAll('[data-rged]').forEach(function(b){b.onclick=function(){var r=R.regras.find(function(x){return x.chave===b.dataset.rged;});var box=document.getElementById('rge-'+r.chave);
      if(box.style.display!=='none'){box.style.display='none';return;}
      box.innerHTML='<label class="a2-sm">Assunto</label><input class="a2-in" id="rgs-'+r.chave+'" value="'+esc(r.assunto)+'"><label class="a2-sm">Texto (use {nome}; [Texto do botão] vira botão para o app)</label><textarea class="a2-in" rows="12" id="rgc-'+r.chave+'">'+esc(r.corpo)+'</textarea><button class="a2-btn a2-pri" id="rgsv-'+r.chave+'">Salvar texto</button>';
      box.style.display='';
      document.getElementById('rgsv-'+r.chave).onclick=async function(){var a=document.getElementById('rgs-'+r.chave).value.trim(),c=document.getElementById('rgc-'+r.chave).value.trim();if(!a||!c){alert('Assunto e texto são obrigatórios.');return;}
        if(!await a2Confirm({titulo:'Salvar texto',texto:'Salvar o novo texto de "'+r.nome+'"? Vale para os próximos envios.',ok:'Salvar'}))return;
        try{await PA('regua_salvar',{chave:r.chave,assunto:a,corpo:c});}catch(e){alert(e.message);return;}renderRegua();};};});
  }catch(e){bx.innerHTML=erroHtml(e);}
}

/* =================== ligação com o painel existente =================== */
window.loadDashboardAdmin=renderDashboard;
window.loadChat=renderChat;
window.loadPlanos=renderPlanos;
window.renderAdmResumo=renderResumo;
window.renderAdmChips=function(){};
window.renderAdmGrid=function(){renderAlunos();};
var _la=window.loadAdmin;
window.loadAdmin=async function(){AL.dados=null;var r=await _la.apply(this,arguments);return r;};
var _rd=window.renderDisparos;
window.renderDisparos=async function(){var r=await _rd.apply(this,arguments);renderRegua();return r;};
var _sv=window.switchAdminView;
window.switchAdminView=function(t){
  var hd=document.getElementById('a2-paghdr'); if(hd)hd.style.display='none';
  var r=_sv.apply(this,arguments);
  var sa=document.getElementById('screen-admin'); if(sa)sa.classList.toggle('dash-wide',t==='dashboard'||t==='alunos'||t==='chat'||t==='pagamentos');
  if(t==='pagamentos')renderPagHdr();
  var ux=document.getElementById('ux-out'); if(ux){var c=ux.closest('.card');if(c&&c.parentNode&&c.parentNode.id!=='dashboard-view')c.style.display='none';}
  return r;
};

/* estilos */
var css='.a2-q{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;border:1px solid var(--border);background:transparent;color:var(--muted);font-size:11px;font-weight:800;cursor:pointer;padding:0;vertical-align:middle;margin-left:2px}'+
'#a2-pop{position:absolute;z-index:100000;background:var(--card);border:1px solid var(--border);border-radius:10px;padding:10px 12px;font-size:13px;line-height:1.45;color:var(--text);box-shadow:0 8px 24px rgba(0,0,0,.5)}#a2-pop b{display:block;margin-bottom:4px}'+
'.a2-ov{position:fixed;inset:0;background:rgba(0,0,0,.75);z-index:100001;display:flex;align-items:center;justify-content:center;padding:16px}.a2-modal{background:var(--card);border:1px solid var(--border);border-radius:14px;max-width:460px;width:100%;padding:18px;color:var(--text)}.a2-mt{font-size:18px;font-weight:800;margin-bottom:8px}.a2-mb{font-size:15px;line-height:1.5;margin-bottom:12px}.a2-mf{display:flex;gap:8px;justify-content:flex-end;margin-top:12px}'+
'.a2-btn{background:transparent;border:1px solid var(--border);color:var(--text);border-radius:10px;padding:8px 12px;font-size:13px;font-weight:700;cursor:pointer;margin:4px 4px 0 0}.a2-btn:disabled{opacity:.4;cursor:default}.a2-pri{background:var(--g);border-color:var(--g);color:#0E1113}.a2-danger{background:var(--err);border-color:var(--err);color:#0E1113}.a2-ghost{color:var(--muted)}'+
'.a2-in{width:100%;box-sizing:border-box;background:#111;border:1px solid var(--border);color:var(--text);border-radius:10px;padding:10px;font-size:14px;margin:6px 0;font-family:inherit}.a2-err{color:var(--err);font-size:13px}.a2-prev{white-space:pre-wrap;background:#111;border:1px solid var(--border);border-radius:8px;padding:10px;margin:8px 0;font-size:14px;max-height:220px;overflow:auto}'+
'.a2-chip{background:#111;border:1px solid var(--border);color:var(--muted);border-radius:20px;padding:7px 13px;font-size:13px;font-weight:700;cursor:pointer;margin:0 6px 6px 0}.a2-chip.on{background:var(--g);border-color:var(--g);color:#0E1113}'+
'.a2-per{display:flex;flex-wrap:wrap;align-items:center}.a2-perc input{background:#111;border:1px solid var(--border);color:var(--text);border-radius:8px;padding:6px;margin:0 4px 6px}.a2-perlbl{font-size:13px;color:var(--muted);margin-left:4px}'+
'.a2-note{font-size:12px;color:var(--muted);margin-top:8px;line-height:1.45}.a2-mut{color:var(--muted)}.a2-sm{font-size:12px;color:var(--muted)}.a2-sub{font-size:13px;color:var(--muted);margin:14px 0 6px}'+
'.a2-sec{font-size:13px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin:18px 4px 8px}.a2-sec span{text-transform:none;letter-spacing:0;font-weight:400}'+
'.a2-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:10px}.a2-kpi{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:12px}.a2-kl{font-size:12px;color:var(--muted);font-weight:700}.a2-kv{font-size:24px;font-weight:800;margin:4px 0 2px;font-variant-numeric:tabular-nums}.a2-ks{font-size:12px;color:var(--muted)}.a2-alert{border-color:var(--err)}.a2-alert .a2-kv{color:var(--err)}'+
'.a2-leg{display:flex;gap:14px;font-size:12px;color:var(--muted);margin-top:4px}.a2-leg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:middle}'+
'.a2-ul{margin:0;padding-left:18px;font-size:14px;line-height:1.55}.a2-ul li{margin-bottom:6px}'+
'.a2-tw{overflow-x:auto;-webkit-overflow-scrolling:touch}.a2-t{width:100%;border-collapse:collapse;font-size:13px}.a2-t th{text-align:left;color:var(--muted);font-weight:700;padding:6px 8px;white-space:nowrap;border-bottom:1px solid var(--border)}.a2-t td{padding:8px;border-top:1px solid var(--border);vertical-align:top;font-variant-numeric:tabular-nums}.a2-t small{color:var(--muted)}.a2-sort{cursor:pointer;user-select:none}.a2-sort.on{color:var(--text)}'+
'.a2-al td{white-space:nowrap}.a2-al td:nth-child(2),.a2-al td:nth-child(4),.a2-al td:nth-child(12){white-space:normal;min-width:140px}.a2-nome{cursor:pointer;text-decoration:underline dotted}.a2-mail{font-size:11px;color:var(--muted)}'+
'.a2-filt{display:grid;grid-template-columns:2fr 1fr 1fr 1.4fr;gap:8px;margin:6px 0}@media(max-width:760px){.a2-filt{grid-template-columns:1fr 1fr}.a2-filt input{grid-column:1/-1}}.a2-chk{font-size:13px;color:var(--muted);display:block;margin:4px 0 8px}'+
'.a2-bulk{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:6px 0;font-size:13px}.a2-cnt{font-size:13px;color:var(--muted);margin:6px 0}.a2-pag{display:flex;align-items:center;gap:8px;justify-content:flex-end;font-size:13px;color:var(--muted);margin-top:8px}.a2-pag select{background:#111;color:var(--text);border:1px solid var(--border);border-radius:8px;padding:4px}'+
'#a2-menu{position:absolute;z-index:100000;background:var(--card);color:var(--text);border:1px solid var(--border);border-radius:10px;padding:4px;width:220px;box-shadow:0 8px 24px rgba(0,0,0,.5)}#a2-menu button{display:block;width:100%;text-align:left;background:none;border:0;color:inherit;font-weight:600;padding:9px 10px;font-size:14px;border-radius:8px;cursor:pointer}#a2-menu button:hover{background:var(--card2)}'+
'.a2-health{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px}.a2-hi{border:1px solid var(--border);border-radius:10px;padding:10px;display:flex;gap:10px;align-items:center}.a2-hi b{font-size:20px;min-width:30px}.a2-hi span{font-size:13px;color:var(--muted)}.a2-hi.warn{border-color:var(--vip)}.a2-hi.warn b{color:var(--vip-txt)}.a2-hi.bad{border-color:var(--err)}.a2-hi.bad b{color:var(--err)}.a2-hi.ok b{color:var(--g)}'+
'.a2-dup{border:1px solid var(--border);border-radius:10px;padding:8px 10px;margin:8px 0}.a2-dupi{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--border)}.a2-dupi:first-child{border-top:0}'+
'.a2-dl dt{font-weight:800;margin-top:10px}.a2-dl dd{margin:2px 0 0;color:var(--muted);font-size:14px;line-height:1.45}.a2-chips2{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.a2-tag{background:#1f1f1f;border-radius:12px;padding:4px 10px;font-size:13px}'+
'.a2-tk{padding:14px}.a2-late{border-left:4px solid var(--err)}.a2-tkh{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}.a2-tkm{font-size:15px;margin:8px 0;white-space:pre-wrap}.a2-tkctx{font-size:12px;color:var(--muted);background:#111;border-radius:8px;padding:8px;margin:6px 0}.a2-tkctx a{color:var(--g)}.a2-tkf{display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:13px;color:var(--muted)}.a2-tkf select{background:#111;color:var(--text);border:1px solid var(--border);border-radius:8px;padding:4px}.a2-tka{margin-top:6px}.a2-tkr{margin-top:8px}.a2-warn{background:#3a2e0a;color:#ffcf66;border-radius:8px;padding:8px 10px;font-size:13px;margin:6px 0}'+
'.a2-cnt{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px}.a2-ordm{font-size:13px;color:var(--muted);display:none;align-items:center;gap:6px}.a2-ordm select{background:#111;color:var(--text);border:1px solid var(--border);border-radius:8px;padding:6px}.a2-ordm .a2-btn{margin:0;padding:5px 9px}'+
'@media(max-width:760px){.a2-rec thead{display:none}.a2-rec,.a2-rec tbody{display:block}.a2-rec tr{display:grid;grid-template-columns:1fr 1fr;gap:6px 12px;padding:10px 0;border-top:1px solid var(--border)}.a2-rec td{display:block;border:0;padding:0}.a2-rec td[data-l]::before{content:attr(data-l);display:block;font-size:11px;color:var(--muted);font-weight:700}.a2-ordm{display:flex}.a2-al thead{display:none}.a2-al,.a2-al tbody{display:block}.a2-al tr{display:grid;grid-template-columns:1fr 1fr;gap:6px 14px;padding:12px 0;border-top:1px solid var(--border)}.a2-al td{display:block;border:0;padding:0;white-space:normal!important;min-width:0!important;font-size:14px}.a2-al td[data-l]::before,.a2-rec td[data-l]::before{content:attr(data-l);display:block;font-size:11px;color:var(--muted);font-weight:700;margin-bottom:1px}.a2-al tr{position:relative;padding-left:34px}.a2-al .a2-c-sel{position:absolute;left:0;top:14px}.a2-al .a2-c-sel input{width:20px;height:20px}.a2-al .a2-c-nome,.a2-al .a2-c-sit{grid-column:1/-1}.a2-al .a2-c-nome b{font-size:16px}.a2-al .a2-mais{padding:6px 12px!important;font-size:16px}.a2-tw{overflow-x:visible}.a2-t:not(.a2-al){display:block;overflow-x:auto}.a2-pag{justify-content:center;flex-wrap:wrap}}'+
'.a2-rg{border-top:1px solid var(--border);padding:10px 0}.a2-rgh{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}.a2-pl td,.a2-pl th{font-size:14px}';
var st=document.createElement('style');st.id='a2-css';st.textContent=css;document.head.appendChild(st);

/* =================== HEART (dez/2026) =================== */
var HEART_METAS = { H: 68, E: 60, A: 20, R: 25, T: 70 }; // ajuste aqui as metas
function heartCel(letra, nome, valor, unidade, meta, detalhe) {
  var tem = valor != null && !isNaN(valor);
  var ok = tem && valor >= meta;
  var cor = !tem ? 'var(--muted)' : (ok ? 'var(--g)' : '#f5b942');
  return '<div class="a2-kpi" style="border-left:3px solid ' + cor + '"><div class="a2-kl"><b style="color:' + cor + '">' + letra + '</b> · ' + esc(nome) + '</div>' +
    '<div class="a2-kv" style="color:' + cor + '">' + (tem ? String(valor).replace('.', ',') + unidade : '—') + '</div>' +
    '<div class="a2-ks">meta ' + meta + unidade + (detalhe ? ' · ' + detalhe : '') + '</div></div>';
}
function heartHtml(A, K, C, U) {
  try {
    var H = U && U.n ? Number(U.media) : null;
    var E = n0(K.ativos) ? Math.round(n0(K.registraram) / n0(K.ativos) * 100) : null;
    var Ad = n0(A.ns_novos) ? Math.round(n0(A.ns_novos_ativados) / n0(A.ns_novos) * 100) : null;
    var coorte = (C || []).filter(function (c) { return n0(c.elig30) > 0; })[0]; // coortes vêm da mais nova para a mais antiga;
    var R = coorte ? Math.round(n0(coorte.d30) / n0(coorte.elig30) * 100) : null;
    return '<div class="card"><div class="ctitle">HEART ' + q('heart') + '</div><div class="a2-grid">' +
      heartCel('H', 'Satisfação (SUS)', H, '', HEART_METAS.H, U && U.n ? U.n + ' resposta(s)' : 'sem respostas') +
      heartCel('E', 'Engajamento', E, '%', HEART_METAS.E, int(K.registraram) + ' de ' + int(K.ativos) + ' ativos registraram') +
      heartCel('A', 'Adoção (ativação 14 dias)', Ad, '%', HEART_METAS.A, int(A.ns_novos_ativados) + ' de ' + int(A.ns_novos) + ' cadastros') +
      heartCel('R', 'Retenção D30', R, '%', HEART_METAS.R, coorte ? 'coorte ' + esc(coorte.mes) + ': ' + int(coorte.d30) + ' de ' + int(coorte.elig30) : 'aguardando coorte com 30 dias') +
      '<div id="heart-t">' + heartCel('T', 'Sucesso na tarefa', null, '%', HEART_METAS.T, 'carregando…') + '</div>' +
      '</div></div>';
  } catch (e) { return ''; }
}
async function carregarHeartT() {
  var el = document.getElementById('heart-t'); if (!el) return;
  try {
    var r = await sb.rpc('painel_heart', { dias: 28 });
    if (r.error) throw r.error;
    var d = r.data || {};
    var ini = n0(d.sessoes_iniciadas), ok = n0(d.sessoes_completas);
    var T = ini ? Math.round(ok / ini * 100) : null;
    var det = ini ? ok + ' de ' + ini + ' sessões completas · ' + n0(d.sessoes_abandonadas) + ' abandonadas' + (d.minutos_mediana != null ? ' · ' + d.minutos_mediana + ' min (mediana)' : '') : 'sem sessões nos últimos 28 dias';
    el.innerHTML = heartCel('T', 'Sucesso na tarefa', T, '%', HEART_METAS.T, det);
  } catch (e) {
    el.innerHTML = heartCel('T', 'Sucesso na tarefa', null, '%', HEART_METAS.T, 'rode sql/heart.sql no Supabase para ativar');
  }
}

})();

