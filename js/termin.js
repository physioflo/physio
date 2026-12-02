(function(){
  var API = 'https://basecamp-pongau.at/termine/api.php';
  try { var q = new URLSearchParams(location.search); if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && q.get('api')) API = q.get('api'); } catch(e) {}
  var OFFER = 'eswt', TEL = '0660 380 27 10';
  var WD = ['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
  var WDS = ['So','Mo','Di','Mi','Do','Fr','Sa'];
  var MO = ['Jänner','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
  var st = {days:[], date:null, start:null, time:null, type:'S', dur:15};
  function $(s){ return document.querySelector(s); }
  function esc(s){ return String(s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function dobj(s){ var p = s.split('-'); return new Date(+p[0], +p[1]-1, +p[2]); }
  function hm(m){ return String(Math.floor(m/60)).padStart(2,'0') + ':' + String(m%60).padStart(2,'0'); }
  function longDate(s){ var d = dobj(s); return WD[d.getDay()] + ', ' + d.getDate() + '. ' + MO[d.getMonth()] + ' ' + d.getFullYear(); }
  function api(q, opt){ return fetch(API + q, opt || {cache:'no-store'}).then(function(r){ return r.json().then(function(j){ return {status:r.status, json:j}; }, function(){ return {status:r.status, json:{}}; }); }); }

  function steps(n){
    document.querySelectorAll('.bk-steps li').forEach(function(li){ var s = +li.dataset.s; li.className = s < n ? 'ok' : (s === n ? 'cur' : ''); });
  }
  function msg(title, text){
    var m = $('#bk-msg');
    m.innerHTML = '<b>' + esc(title) + '</b>' + text;
    m.hidden = false; $('#s-day').hidden = true;
  }
  function summary(){
    var d = $('#sum-day'), t = $('#sum-time');
    d.textContent = st.date ? longDate(st.date) : 'noch offen'; d.className = st.date ? 'set' : '';
    t.textContent = st.time ? st.time + ' – ' + hm(st.start + st.dur) + ' Uhr' : 'noch offen'; t.className = st.time ? 'set' : '';
  }

  function load(){
    $('#bk-days').innerHTML = '<div class="bk-load"><i></i><i></i><i></i></div>';
    api('?a=slots&offer=' + OFFER).then(function(r){
      var j = r.json || {};
      if (!j.ok) return msg('Online-Buchung derzeit nicht verfügbar.', ' Bitte vereinbaren Sie Ihren Termin telefonisch unter <a href="tel:+436603802710">' + TEL + '</a>.');
      if (j.offer && j.offer.types && j.offer.types[0]) st.dur = j.offer.types[0].dur;
      if (!j.open) return msg('Online-Buchung gerade nicht möglich.', ' Bitte vereinbaren Sie Ihren Termin telefonisch unter <a href="tel:+436603802710">' + TEL + '</a>.');
      st.days = j.days || [];
      if (!st.days.length) {
        var today = new Date(); today.setHours(0,0,0,0);
        var s = j.offer && j.offer.start;
        if (s && dobj(s) > today) return msg('Online-Termine ab ' + dobj(s).getDate() + '. ' + MO[dobj(s).getMonth()] + ' ' + dobj(s).getFullYear() + '.', ' Die ersten freien Zeiten erscheinen hier rechtzeitig. Gerne können Sie auch anrufen: <a href="tel:+436603802710">' + TEL + '</a>.');
        return msg('Derzeit sind alle Termine vergeben.', ' Bitte schauen Sie in ein paar Tagen wieder vorbei oder rufen Sie an: <a href="tel:+436603802710">' + TEL + '</a>.');
      }
      $('#bk-msg').hidden = true; $('#s-day').hidden = false;
      renderDays();
    }).catch(function(){ msg('Verbindung fehlgeschlagen.', ' Bitte versuchen Sie es später noch einmal oder rufen Sie an: <a href="tel:+436603802710">' + TEL + '</a>.'); });
  }

  function renderDays(){
    $('#bk-days').innerHTML = st.days.map(function(d){
      var o = dobj(d.date), n = d.slots.length;
      return '<button type="button" class="bk-day" role="listitem" data-date="' + d.date + '" aria-pressed="' + (st.date === d.date) + '">' +
        '<span class="wd">' + WD[o.getDay()] + '</span><span class="dn">' + o.getDate() + '</span><span class="mo">' + MO[o.getMonth()] + ' ' + o.getFullYear() + '</span>' +
        '<span class="fr"><i></i>' + n + (n === 1 ? ' Termin' : ' Termine') + ' frei</span></button>';
    }).join('');
  }
  function renderSlots(){
    var d = st.days.filter(function(x){ return x.date === st.date; })[0];
    $('#bk-dayname').textContent = longDate(st.date);
    $('#bk-slots').innerHTML = d ? d.slots.map(function(s){ return '<button type="button" class="bk-slot" data-start="' + s.start + '" data-time="' + s.time + '" aria-pressed="' + (st.start === s.start) + '">' + s.time + '</button>'; }).join('') : '';
  }

  document.addEventListener('click', function(e){
    var day = e.target.closest('.bk-day');
    if (day) {
      st.date = day.dataset.date; st.start = null; st.time = null;
      renderDays(); renderSlots(); summary();
      $('#s-time').hidden = false; $('#s-form').hidden = true; steps(2);
      if (window.innerWidth < 960) $('#s-time').scrollIntoView({behavior:'smooth', block:'start'});
      return;
    }
    var sl = e.target.closest('.bk-slot');
    if (sl) {
      st.start = +sl.dataset.start; st.time = sl.dataset.time;
      renderSlots(); summary();
      $('#s-form').hidden = false; steps(3);
      if (window.innerWidth < 960) $('#s-form').scrollIntoView({behavior:'smooth', block:'start'});
      return;
    }
    if (e.target.closest('#bk-again')) {
      st.date = st.start = st.time = null; summary();
      $('#s-done').hidden = true; $('.bk-steps').hidden = false; $('.bk-side').hidden = false; $('#buchung').classList.remove('done-mode');
      $('#s-time').hidden = true; $('#s-form').hidden = true; $('#s-form').reset(); steps(1); load();
      $('#buchung').scrollIntoView({behavior:'smooth', block:'start'});
    }
  });

  function err(t){ var e = $('#bk-err'); e.textContent = t; e.hidden = !t; }
  $('#s-form').addEventListener('submit', function(e){
    e.preventDefault(); err('');
    var vn = $('#vn'), nn = $('#nn'), tel = $('#tel'), c = $('#consent'), bad = false;
    [vn, nn].forEach(function(i){ var ok = /\p{L}/u.test(i.value); i.classList.toggle('bad', !ok); if (!ok) bad = true; });
    var tok = /^\+?[0-9][0-9 \/()\-]{5,24}$/.test(tel.value.trim()); tel.classList.toggle('bad', !tok); if (!tok) bad = true;
    c.parentNode.classList.toggle('bad', !c.checked);
    if (bad) return err('Bitte Vorname, Nachname und eine Mobilnummer angeben, zum Beispiel 0660 1234567.');
    if (!c.checked) return err('Bitte bestätigen Sie die Zustimmung zur Datenverarbeitung.');
    var btn = $('#bk-submit'); btn.disabled = true; btn.querySelector('span').textContent = 'Wird gesendet …';
    var body = {offer:OFFER, type:st.type, date:st.date, start:st.start, vn:vn.value.trim(), nn:nn.value.trim(), tel:tel.value.trim(), consent:true, consent_v:'pv-2026-12', hp:$('#hp').value};
    api('?a=request', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)}).then(function(r){
      btn.disabled = false; btn.querySelector('span').textContent = 'Termin buchen';
      if (r.json && r.json.ok) return done(body.vn);
      if (r.status === 409) { err('Dieser Termin wurde gerade vergeben. Bitte wählen Sie eine andere Uhrzeit.'); st.start = st.time = null; summary(); load(); $('#s-form').hidden = true; steps(1); return; }
      if (r.status === 429) return err('Es wurden gerade mehrere Buchungen gesendet. Bitte versuchen Sie es später noch einmal oder rufen Sie an: ' + TEL + '.');
      if (r.status === 503) return err('Online-Buchung ist gerade nicht möglich. Bitte rufen Sie an: ' + TEL + '.');
      err('Das hat leider nicht geklappt. Bitte prüfen Sie Ihre Angaben oder rufen Sie an: ' + TEL + '.');
    }).catch(function(){ btn.disabled = false; btn.querySelector('span').textContent = 'Termin buchen'; err('Keine Verbindung. Bitte versuchen Sie es noch einmal oder rufen Sie an: ' + TEL + '.'); });
  });

  ['#vn','#nn','#tel'].forEach(function(id){ $(id).addEventListener('input', function(){ this.classList.remove('bad'); if (!document.querySelector('#s-form .bad')) err(''); }); });
  $('#consent').addEventListener('change', function(){ this.parentNode.classList.remove('bad'); if (!document.querySelector('#s-form .bad')) err(''); });
  function done(vn){
    var o = dobj(st.date);
    $('#bk-thanks').textContent = 'Danke, ' + vn + '.';
    $('#t-wd').textContent = WDS[o.getDay()]; $('#t-d').textContent = o.getDate(); $('#t-m').textContent = MO[o.getMonth()];
    $('#t-time').textContent = longDate(st.date).split(', ')[0] + ', ' + st.time + ' – ' + hm(st.start + st.dur) + ' Uhr';
    ['#s-day','#s-time','#s-form','#bk-msg'].forEach(function(s){ $(s).hidden = true; });
    $('.bk-steps').hidden = true; $('.bk-side').hidden = true; $('#s-done').hidden = false; $('#buchung').classList.add('done-mode');
    $('#buchung').scrollIntoView({behavior:'smooth', block:'start'});
  }
  load();
})();
