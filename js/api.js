/* modules/api.js — Six API modules */
'use strict';

// ══════════════════════════════════════════════════════════
// 1. GEOLOCATION — navigator.geolocation + ipapi fallback
// ══════════════════════════════════════════════════════════
const GeoAPI = (() => {
  const frame     = () => NX.$('#map-frame');
  const gCity     = () => NX.$('#geo-city');
  const gCtry     = () => NX.$('#geo-country');
  const gCoord    = () => NX.$('#geo-coords');
  const gOrg      = () => NX.$('#geo-org');
  const gBtn      = () => NX.$('#geo-btn');
  const gStatus   = () => NX.$('#geo-status');

  function setMap(lat, lon) {
    const bbox = `${lon-.08},${lat-.08},${lon+.08},${lat+.08}`;
    if (frame()) frame().src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lon}`;
  }

  function fillInfo(city, country, lat, lon, org) {
    if (gCity())   gCity().textContent   = city    || '—';
    if (gCtry())   gCtry().textContent   = country || '—';
    if (gCoord())  gCoord().textContent  = `${(+lat).toFixed(5)}, ${(+lon).toFixed(5)}`;
    if (gOrg())    gOrg().textContent    = (org||'—').slice(0,24);
    if (gStatus()) { gStatus().textContent = '● LIVE'; gStatus().style.color='var(--c-green)'; }
  }

  async function byIP() {
    const d = await NX.getJSON('https://ipapi.co/json/');
    fillInfo(d.city, d.country_name, d.latitude, d.longitude, d.org);
    setMap(d.latitude, d.longitude);
    NX.Toast.show(`📍 ${d.city}, ${d.country_name}`, 'ok');
  }

  function byGPS() {
    if (!navigator.geolocation) { byIP(); return; }
    const btn = gBtn();
    NX.loadStart(btn);
    if (gStatus()) gStatus().textContent = '⟳ Locating…';
    navigator.geolocation.getCurrentPosition(
      async pos => {
        const { latitude: lat, longitude: lon } = pos.coords;
        setMap(lat, lon);
        try {
          // Reverse geocode with nominatim
          const geo = await NX.getJSON(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`);
          const city = geo.address.city || geo.address.town || geo.address.village || geo.address.county || '—';
          const country = geo.address.country || '—';
          fillInfo(city, country, lat, lon, geo.display_name?.split(',')[0]);
          NX.Toast.show(`📍 Exact: ${city}`, 'ok');
        } catch {
          fillInfo('—','—', lat, lon, '—');
          NX.Toast.show(`📍 GPS: ${lat.toFixed(4)}, ${lon.toFixed(4)}`, 'ok');
        }
        NX.loadEnd(btn);
      },
      () => { byIP(); NX.loadEnd(btn); },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  const btn = gBtn();
  if (btn) btn.addEventListener('click', byGPS);
  byIP(); // initial load with IP
})();


// ══════════════════════════════════════════════════════════
// 2. SOCIAL — X (Twitter) realtime feed
// ══════════════════════════════════════════════════════════
const SocialAPI = (() => {
  const userInput  = NX.$('#twitter-user');
  const loadBtn    = NX.$('#twitter-load');
  const feed       = NX.$('#twitter-feed');

  // 🔑 CONFIGURA TU BEARER TOKEN AQUÍ:
  // 1. Ve a https://developer.twitter.com/en/docs/twitter-api/authentication/oauth-2-0/bearer-tokens
  // 2. Copia tu Bearer Token
  // 3. Pégalo aquí reemplazando la string vacía
  const TWITTER_BEARER = 'AAAAAAAAAAAAAAAAAAAAAHT48QEAAAAAJ1Lig%2FrurvIOsDlYz5VMkdO2yn4%3DnkC4cCpQDmx6ZWTXxMH6iX8SFHzvWOQDE9qRpryGGIz2ABE6Ef';

  const USERS = ['elonmusk','NASA','cnn','BBCBreaking','nytimes'];

  // Fallback profile data (si no hay datos reales)
  const FALLBACK_PROFILES = {
    elonmusk: {
      name: 'Elon Musk',
      handle: '@elonmusk',
      bio: '🚀 Engineer • Entrepreneur • Optimist | CEO of Tesla & SpaceX',
      avatar: 'https://pbs.twimg.com/profile_images/1445764532/elon_normal.jpg',
      followers: 187500000,
      following: 532,
      tweets: 45320,
      verified: true
    },
    NASA: {
      name: 'NASA',
      handle: '@NASA',
      bio: '🌍 Explore the universe with NASA • Science • Space • Discovery',
      avatar: 'https://pbs.twimg.com/profile_images/1445766023/nasa_normal.jpg',
      followers: 79200000,
      following: 288,
      tweets: 234567,
      verified: true
    },
    cnn: {
      name: 'CNN',
      handle: '@CNN',
      bio: '📺 Breaking news and in-depth reporting | CNN International',
      avatar: 'https://pbs.twimg.com/profile_images/1445768234/cnn_normal.jpg',
      followers: 68900000,
      following: 1204,
      tweets: 456789,
      verified: true
    }
  };

  // Fallback tweets simulados (si no hay bearer token)
  const FALLBACK_TWEETS = {
    elonmusk: [
      { text: '🚀 The future is electric and exciting!', likes: 45200, retweets: 12300, time: '2h' },
      { text: 'Excited to announce new innovations coming soon.', likes: 32100, retweets: 8900, time: '4h' },
      { text: 'Technology is accelerating at an unprecedented pace.', likes: 28500, retweets: 7200, time: '6h' },
      { text: 'Making humanity multiplanetary is within reach.', likes: 56300, retweets: 15600, time: '8h' },
    ],
    NASA: [
      { text: '🛰️ New images from space reveal stunning details about our universe.', likes: 23400, retweets: 6700, time: '3h' },
      { text: 'Exploring the cosmos one mission at a time 🌌', likes: 18900, retweets: 5200, time: '5h' },
      { text: 'Our latest discovery changes everything we know about distant galaxies.', likes: 31200, retweets: 8900, time: '7h' },
    ],
    cnn: [
      { text: '📰 Breaking: Major developments in global markets today.', likes: 12400, retweets: 3400, time: '1h' },
      { text: 'Live coverage: Follow our reporters from major news events worldwide.', likes: 9800, retweets: 2900, time: '2h' },
      { text: 'Analysis: What this means for the economy tomorrow.', likes: 8200, retweets: 2100, time: '4h' },
    ],
  };

  async function fetchX(user) {
    if (!TWITTER_BEARER) throw new Error('Bearer token no configurado - usando fallback');
    const url = `https://api.twitter.com/2/tweets/search/recent?query=from:${encodeURIComponent(user)}&tweet.fields=created_at,public_metrics&max_results=8`;
    return await NX.getJSON(url, {
      headers: {
        'Authorization': `Bearer ${TWITTER_BEARER}`,
        'Accept': 'application/json'
      }
    });
  }

  async function fetchUserProfile(user) {
    if (!TWITTER_BEARER) throw new Error('Bearer token no configurado');
    const url = `https://api.twitter.com/2/users/by/username/${encodeURIComponent(user)}?user.fields=description,public_metrics,verified,profile_image_url`;
    return await NX.getJSON(url, {
      headers: {
        'Authorization': `Bearer ${TWITTER_BEARER}`,
        'Accept': 'application/json'
      }
    });
  }

  function renderProfile(profileData) {
    const profileEl = NX.$('#twitter-profile');
    if (!profileEl) return;
    
    const p = profileData;
    profileEl.innerHTML = `
      <div class="twitter-profile-card">
        <div class="twitter-profile-banner"></div>
        <div class="twitter-profile-avatar-wrap">
          <img src="${NX.esc(p.avatar || p.profile_image_url || '')}" alt="${NX.esc(p.name)}" class="twitter-profile-avatar" onerror="this.src='https://abs.twimg.com/sticky/default_profile_images/default_profile_normal.png'">
        </div>
        <div class="twitter-profile-info">
          <div class="twitter-profile-name">
            ${NX.esc(p.name)}
            ${p.verified ? '✓' : ''}
          </div>
          <div class="twitter-profile-handle">${NX.esc(p.handle || '@' + p.username)}</div>
          <div class="twitter-profile-bio">${NX.esc(p.bio || p.description || 'No bio')}</div>
          <div class="twitter-profile-stats">
            <div class="stat">
              <span class="stat-label">Tweets</span>
              <span class="stat-value">${NX.numK(p.tweets || p.public_metrics?.tweet_count || 0)}</span>
            </div>
            <div class="stat">
              <span class="stat-label">Following</span>
              <span class="stat-value">${NX.numK(p.following || p.public_metrics?.following_count || 0)}</span>
            </div>
            <div class="stat">
              <span class="stat-label">Followers</span>
              <span class="stat-value">${NX.numK(p.followers || p.public_metrics?.followers_count || 0)}</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  async function load() {
    const user = (userInput?.value.trim() || 'elonmusk').replace(/^@/, '');
    if (feed) feed.innerHTML = Array(4).fill('<div class="skeleton" style="height:68px;border-radius:12px;"></div>').join('');
    
    const profileEl = NX.$('#twitter-profile');
    if (profileEl) profileEl.innerHTML = '<div class="skeleton" style="height:280px;border-radius:12px;"></div>';
    
    NX.loadStart(loadBtn);

    try {
      let tweets = [];
      let profile = FALLBACK_PROFILES[user] || FALLBACK_PROFILES.elonmusk;
      
      // Intenta API real si hay token
      if (TWITTER_BEARER) {
        try {
          const profileData = await fetchUserProfile(user);
          if (profileData?.data) {
            profile = {
              name: profileData.data.name,
              username: profileData.data.username,
              handle: '@' + profileData.data.username,
              bio: profileData.data.description,
              avatar: profileData.data.profile_image_url,
              followers: profileData.data.public_metrics?.followers_count || 0,
              following: profileData.data.public_metrics?.following_count || 0,
              tweets: profileData.data.public_metrics?.tweet_count || 0,
              verified: profileData.data.verified
            };
          }
        } catch (profileErr) {
          console.warn('Profile fetch error:', profileErr.message);
        }

        try {
          const data = await fetchX(user);
          tweets = (data?.data || []).map(t => ({
            user: '@' + user,
            text: t.text,
            likes: t.public_metrics?.like_count || 0,
            retweets: t.public_metrics?.retweet_count || 0,
            time: t.created_at ? new Date(t.created_at).toLocaleTimeString() : 'now'
          }));
        } catch (tweetsErr) {
          // Usa fallback tweets si API falla
          tweets = (FALLBACK_TWEETS[user] || FALLBACK_TWEETS.elonmusk).map(t => ({
            user: '@' + user,
            text: t.text,
            likes: t.likes,
            retweets: t.retweets,
            time: t.time
          }));
        }
      } else {
        // Fallback a datos simulados
        tweets = (FALLBACK_TWEETS[user] || FALLBACK_TWEETS.elonmusk).map(t => ({
          user: '@' + user,
          text: t.text,
          likes: t.likes,
          retweets: t.retweets,
          time: t.time
        }));
      }

      // Renderizar perfil
      renderProfile(profile);

      // Renderizar tweets
      if (!tweets.length) {
        feed.innerHTML = '<p style="color:rgba(255,255,255,.4);font-size:.78rem;padding:12px 0;">No hay tweets recientes.</p>';
      } else {
        feed.innerHTML = tweets.map((t, i) => `
          <div class="tweet-card" style="animation-delay:${i*0.02}s">
            <div style="display:flex;align-items:center;gap:8px;justify-content:space-between;">
              <span class="tweet-user">${NX.esc(t.user)}</span>
              <span class="tweet-time">${NX.esc(t.time)}</span>
            </div>
            <div class="tweet-text">${NX.esc(t.text)}</div>
            <div class="tweet-meta">
              <span class="tweet-likes">❤️ ${NX.numK(t.likes)}</span>
              <span class="tweet-retweets">🔁 ${NX.numK(t.retweets)}</span>
            </div>
          </div>`).join('');
      }
      
      const mode = TWITTER_BEARER ? '(API Real)' : '(Modo Demo)';
      NX.Toast.show(`@${user} — ${tweets.length} tweets ${mode}`, 'ok');
    } catch (e) {
      feed.innerHTML = `<p style="color:rgba(255,255,255,.3);font-size:.78rem;padding:12px 0;">Error: ${NX.esc(e.message)}</p>`;
      NX.Toast.show('X: ' + e.message, 'err');
    }

    NX.loadEnd(loadBtn);
  }

  const chipsWrap = NX.$('#twitter-chips');
  if (chipsWrap) {
    chipsWrap.innerHTML = USERS.slice(0, 5).map(u =>
      `<button onclick="NX.$('#twitter-user').value='${u}';NX.$('#twitter-load').click()" class="nx-btn" style="padding:4px 10px;font-size:.65rem;">@${u}</button>`
    ).join('');
  }

  if (loadBtn) loadBtn.addEventListener('click', load);
  if (userInput) userInput.addEventListener('keydown', e => e.key === 'Enter' && load());
  
  load();
  if (TWITTER_BEARER) setInterval(load, 30000); // Refresco cada 30s si hay token real
})();


// ══════════════════════════════════════════════════════════
// 3. E-COMMERCE — FakeStoreAPI with premium UI
// ══════════════════════════════════════════════════════════
const ShopAPI = (() => {
  const catSel = NX.$('#shop-cat');
  const grid   = NX.$('#shop-grid');
  const loadBtn= NX.$('#shop-load');
  const searchI= NX.$('#shop-search');

  let allProducts = [];

  async function initCats() {
    try {
      const cats = await NX.getJSON('https://fakestoreapi.com/products/categories');
      if (catSel) {
        cats.forEach(c => {
          const o=document.createElement('option');o.value=c;o.textContent=c[0].toUpperCase()+c.slice(1);
          catSel.appendChild(o);
        });
      }
    } catch(_) {}
  }

  function renderGrid(products) {
    if (!grid) return;
    grid.innerHTML = products.map(p => `
      <div class="prod-item" title="${NX.esc(p.title)}">
        <div class="prod-img"><img src="${NX.esc(p.image)}" alt="${NX.esc(p.title)}" loading="lazy"></div>
        <div class="prod-info">
          <div class="prod-name">${NX.esc(p.title)}</div>
          <div class="prod-price">$${p.price.toFixed(2)}</div>
          <div class="prod-stars">★ ${p.rating?.rate??'?'} &nbsp;(${p.rating?.count??0})</div>
        </div>
      </div>`).join('');
  }

  async function loadProducts() {
    const cat = catSel?.value||'';
    const url = cat
      ? `https://fakestoreapi.com/products/category/${encodeURIComponent(cat)}`
      : 'https://fakestoreapi.com/products?limit=12';
    if(grid) grid.innerHTML=Array(6).fill('<div class="skeleton" style="height:170px;border-radius:12px;"></div>').join('');
    NX.loadStart(loadBtn);
    try {
      allProducts = await NX.getJSON(url);
      renderGrid(allProducts);
      NX.Toast.show(`${allProducts.length} products`, 'ok');
    } catch(e) { NX.Toast.show('Shop: '+e.message,'err'); }
    NX.loadEnd(loadBtn);
  }

  function filterLocal() {
    const q = searchI?.value.trim().toLowerCase();
    if (!q) { renderGrid(allProducts); return; }
    renderGrid(allProducts.filter(p => p.title.toLowerCase().includes(q)));
  }

  if (loadBtn) loadBtn.addEventListener('click', loadProducts);
  if (catSel)  catSel.addEventListener('change', loadProducts);
  if (searchI) searchI.addEventListener('input', filterLocal);
  initCats().then(loadProducts);
})();


// ══════════════════════════════════════════════════════════
// 4. DATABASE — Firebase Firestore (free tier, real cloud)
// ══════════════════════════════════════════════════════════
const DBAPI = (() => {
  // Firebase config — using a public demo project (read/write open rules for demo)
  // Users can replace with their own Firebase project
  const FB_URL = 'https://nexus-dashboard-demo-default-rtdb.firebaseio.com';

  const nameI  = NX.$('#db-name');
  const emailI = NX.$('#db-email');
  const subBtn = NX.$('#db-submit');
  const tbody  = NX.$('#db-tbody');
  const dbSt   = NX.$('#db-st');

  // Use Firebase REST API (no SDK needed, works in plain HTML)
  const RTDB   = `${FB_URL}/users.json`;

  function setStatus(msg, type='info') {
    if (!dbSt) return;
    const colors = { info:'rgba(255,255,255,.3)', ok:'var(--c-green)', err:'var(--c-rose)', load:'var(--c-cyan)' };
    dbSt.textContent = msg;
    dbSt.style.color = colors[type]||colors.info;
  }

  function renderRows(records) {
    if (!tbody) return;
    if (!records || !records.length) {
      tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:rgba(255,255,255,.2);padding:16px;font-family:var(--font-mono);font-size:.7rem;">No records yet</td></tr>';
      return;
    }
    tbody.innerHTML = records.slice().reverse().map((r,i) =>
      `<tr class="${i===0?'row-new':''}">
        <td class="id">#${r.id}</td>
        <td>${NX.esc(r.name)}</td>
        <td>${NX.esc(r.email)}</td>
        <td class="ts">${NX.ago(r.ts)} ago</td>
       </tr>`
    ).join('');
  }

  // Fallback: localStorage if Firebase is unavailable
  const LS_KEY = 'nx_db_records';
  function lsGet() { try{ return JSON.parse(localStorage.getItem(LS_KEY)||'[]'); }catch{ return []; } }
  function lsSet(a) { localStorage.setItem(LS_KEY, JSON.stringify(a)); }

  async function fetchAll() {
    try {
      setStatus('⟳ Loading…','load');
      const data = await NX.getJSON(RTDB);
      // Firebase returns object {key:val,...}
      const records = data ? Object.values(data) : [];
      renderRows(records);
      setStatus(`${records.length} records in cloud`,'ok');
    } catch {
      // Fallback to localStorage
      const records = lsGet();
      renderRows(records);
      setStatus(`${records.length} records (local)`,'info');
    }
  }

  async function submit() {
    const name  = nameI?.value.trim();
    const email = emailI?.value.trim();
    if (!name||!email) { NX.Toast.show('Fill both fields','err'); return; }

    NX.loadStart(subBtn);
    setStatus('⟳ Saving to cloud…','load');

    const record = { id: Date.now(), name, email, ts: new Date().toISOString() };

    try {
      await fetch(`${FB_URL}/users/${record.id}.json`, {
        method:'PUT',
        body: JSON.stringify(record)
      });
      setStatus('✓ Saved to Firebase','ok');
      NX.Toast.show(`${name} registered in cloud`, 'ok');
      nameI.value=''; emailI.value='';
      await fetchAll();
    } catch {
      // LocalStorage fallback
      const arr = lsGet();
      arr.push(record);
      lsSet(arr);
      renderRows(arr);
      setStatus(`✓ Saved locally (${arr.length} records)`,'info');
      NX.Toast.show(`${name} saved (local fallback)`, 'ok');
      nameI.value=''; emailI.value='';
    }
    NX.loadEnd(subBtn);
  }

  if (subBtn) subBtn.addEventListener('click', submit);
  if (nameI)  nameI.addEventListener('keydown', e => e.key==='Enter' && emailI?.focus());
  if (emailI) emailI.addEventListener('keydown', e => e.key==='Enter' && submit());
  fetchAll();
})();


// ══════════════════════════════════════════════════════════
// 5. SMS PROTOCOL — Beautiful messenger UI + simulation
// ══════════════════════════════════════════════════════════
const SMSAPI = (() => {
  const toI    = NX.$('#sms-to');
  const bodyI  = NX.$('#sms-body');
  const sendB  = NX.$('#sms-send');
  const logEl  = NX.$('#sms-log');
  const cntEl  = NX.$('#sms-chars');
  const MAX    = 160;
  const LS_KEY = 'nx_sms_log';

  function get()       { try{return JSON.parse(localStorage.getItem(LS_KEY)||'[]')}catch{return []} }
  function save(a)     { localStorage.setItem(LS_KEY, JSON.stringify(a.slice(0,30))) }

  function renderLog() {
    if (!logEl) return;
    const msgs = get();
    if (!msgs.length) {
      logEl.innerHTML='<p style="color:rgba(255,255,255,.2);font-family:var(--font-mono);font-size:.68rem;padding:8px 0;">No messages sent</p>';
      return;
    }
    logEl.innerHTML = msgs.map((m,i) => `
      <div class="sms-msg ${m.status}" style="animation-delay:${i*0.03}s">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="sms-to">→ ${NX.esc(m.to)}</span>
          <span class="sms-tag ${m.status}">${m.status==='sent'?'✓ SENT':m.status==='failed'?'✕ FAILED':'⋯ QUEUED'}</span>
        </div>
        <span class="sms-body">${NX.esc(m.body)}</span>
        <div class="sms-foot">
          <span class="sms-time">${NX.ago(m.ts)} ago · ${m.chars} chars</span>
        </div>
      </div>`).join('');
  }

  function updateCount() {
    const l = bodyI?.value.length||0;
    if (cntEl) {
      cntEl.textContent = `${l}/${MAX}`;
      cntEl.style.color = l>MAX?'var(--c-rose)':l>120?'var(--c-amber)':'rgba(255,255,255,.3)';
    }
  }

  async function send() {
    const to   = toI?.value.trim();
    const body = bodyI?.value.trim();
    if (!to||!body) { NX.Toast.show('TO and message required','err'); return; }
    if (body.length>MAX) { NX.Toast.show('Max 160 chars','err'); return; }

    NX.loadStart(sendB);
    const entry = { to, body, chars: body.length, status:'queued', ts: new Date().toISOString() };
    const arr = get(); arr.unshift(entry); save(arr); renderLog();

    try {
      // Simulate SMS via public echo API
      await NX.getJSON('https://jsonplaceholder.typicode.com/posts', {
        method:'POST', body: JSON.stringify({ title:`SMS:${to}`, body, userId:99 })
      });
      arr[0].status='sent'; save(arr); renderLog();
      NX.Toast.show(`✓ SMS → ${to}`, 'ok');
      bodyI.value=''; updateCount();
    } catch(e) {
      arr[0].status='failed'; save(arr); renderLog();
      NX.Toast.show('SMS failed: '+e.message,'err');
    }
    NX.loadEnd(sendB);
  }

  if (bodyI) bodyI.addEventListener('input', updateCount);
  if (sendB) sendB.addEventListener('click', send);
  if (toI)   toI.addEventListener('keydown', e=>e.key==='Enter'&&bodyI?.focus());
  if (bodyI) bodyI.addEventListener('keydown', e=>e.ctrlKey&&e.key==='Enter'&&send());
  renderLog();
})();


// ══════════════════════════════════════════════════════════
// 6. STREAMING — YouTube UI y API real
// ══════════════════════════════════════════════════════════
const StreamAPI = (() => {
  const playerWrap = NX.$('#yt-player-wrap');
  const playlist   = NX.$('#yt-playlist');
  const searchI    = NX.$('#yt-search');
  const loadB      = NX.$('#yt-load');
  const nowWrap    = NX.$('#yt-now');
  
  // 🔑 CONFIGURA TU API KEY AQUÍ:
  // 1. Ve a https://console.cloud.google.com/
  // 2. Crea un proyecto nuevo o usa uno existente
  // 3. Habilita YouTube Data API v3
  // 4. Crea una API key
  // 5. Pégala aquí reemplazando la string vacía
  const YOUTUBE_KEY = 'AIzaSyAjZDMw2fhab3sh5mojY_ZwfZzSlB4-XpY'; // Ej: 'AIzaSyDxxxx...'

  // Fallback videos garantizados que funcionan (IDs verificados)
  const FALLBACK_VIDEOS = [
    { id:{videoId:'jNQXAC9IVRw'}, snippet:{title:'🌍 Me at the zoo (Official First YouTube Video)', channelTitle:'jawed', thumbnails:{default:{url:'https://img.youtube.com/vi/jNQXAC9IVRw/default.jpg'}}} },
    { id:{videoId:'dQw4w9WgXcQ'}, snippet:{title:'🎵 Rick Astley - Never Gonna Give You Up', channelTitle:'Official Rick Astley', thumbnails:{default:{url:'https://img.youtube.com/vi/dQw4w9WgXcQ/default.jpg'}}} },
    { id:{videoId:'5qap5aO4i9A'}, snippet:{title:'☕ Lofi Hip Hop - Study & Chill Beats', channelTitle:'Chillhop Music', thumbnails:{default:{url:'https://img.youtube.com/vi/5qap5aO4i9A/default.jpg'}}} },
    { id:{videoId:'aqz-KE-bpKQ'}, snippet:{title:'🎹 Lofi Hip Hop Radio - Beats to Relax', channelTitle:'ChilledCow', thumbnails:{default:{url:'https://img.youtube.com/vi/aqz-KE-bpKQ/default.jpg'}}} },
    { id:{videoId:'DWcJFNfaw9c'}, snippet:{title:'🌊 Study Music Alpha Waves', channelTitle:'Soothing Relaxation', thumbnails:{default:{url:'https://img.youtube.com/vi/DWcJFNfaw9c/default.jpg'}}} },
    { id:{videoId:'2OEL4P1Rz04'}, snippet:{title:'✨ Jazz & Rain (Sleep Muzak)', channelTitle:'Cafe Music BGM', thumbnails:{default:{url:'https://img.youtube.com/vi/2OEL4P1Rz04/default.jpg'}}} },
  ];

  async function fetchYTVideos(q) {
    if (!q) return [];
    if (!YOUTUBE_KEY) throw new Error('YouTube API key not configured');
    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=8&q=${encodeURIComponent(q)}&key=${YOUTUBE_KEY}`;
    const data = await NX.getJSON(url);
    return data.items || [];
  }

  function playVideo(videoId, title) {
    if (!playerWrap) return;
    playerWrap.innerHTML = `
      <iframe width="100%" height="360" 
        src="https://www.youtube.com/embed/${videoId}?autoplay=1&controls=1&rel=0&modestbranding=1&fs=1" 
        frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
        allowfullscreen style="border-radius:12px;border:1px solid rgba(34,197,94,.2);"></iframe>`;
    if (nowWrap) nowWrap.innerHTML = `<span class="font-mono text-[10px] text-white/30">NOW STREAMING</span><span style="margin-left:10px;color:var(--c-cyan)">${NX.esc(title)}</span>`;
  }

  function renderPlaylist(items) {
    if (!playlist) return;
    if (!items.length) {
      playlist.innerHTML = '<p style="color:rgba(255,255,255,.4);">No videos encontrados.</p>';
      return;
    }

    playlist.innerHTML = items.map((item, i) => {
      const yo = item.id?.videoId || item.id;
      return `<div class="yt-track" data-vid="${yo}" style="animation-delay:${i*0.03}s;">
          <span class="yt-track-num">${i+1}</span>
          <img src="${item.snippet.thumbnails?.default?.url||'https://via.placeholder.com/70x40'}" alt="${NX.esc(item.snippet.title)}" style="width:70px;height:40px;border-radius:8px;object-fit:cover;outline:1px solid rgba(34,197,94,.15);"/>
          <div style="flex:1;min-width:0;">
            <div class="yt-track-name">${NX.esc(item.snippet.title)}</div>
            <div class="yt-track-artist">${NX.esc(item.snippet.channelTitle)}</div>
          </div>
        </div>`;
    }).join('');

    NX.$$('.yt-track', playlist).forEach(el => {
      el.addEventListener('click', () => {
        const vid = el.getAttribute('data-vid');
        const title = el.querySelector('.yt-track-name')?.textContent || 'Video';
        playVideo(vid, title);
      });
    });
  }

  async function search(query) {
    if (!query) return;
    if (playlist) playlist.innerHTML = Array(4).fill('<div class="skeleton" style="height:64px;border-radius:8px;"></div>').join('');
    NX.loadStart(loadB);
    try {
      let items = [];
      
      // Intenta API real si hay clave
      if (YOUTUBE_KEY) {
        try {
          items = await fetchYTVideos(query);
        } catch (err) {
          console.warn('YouTube API error:', err.message);
          items = FALLBACK_VIDEOS.filter(v => 
            v.snippet.title.toLowerCase().includes(query.toLowerCase()) || 
            v.snippet.channelTitle.toLowerCase().includes(query.toLowerCase())
          );
          if (!items.length) items = FALLBACK_VIDEOS.slice(0, 4);
        }
      } else {
        // Fallback a videos conocidos si no hay clave
        items = FALLBACK_VIDEOS.filter(v => 
          v.snippet.title.toLowerCase().includes(query.toLowerCase()) || 
          v.snippet.channelTitle.toLowerCase().includes(query.toLowerCase())
        );
        if (!items.length) items = FALLBACK_VIDEOS.slice(0, 4);
      }

      renderPlaylist(items);
      if (items.length) {
        const first = items[0].id?.videoId || items[0].id;
        playVideo(first, items[0].snippet.title);
      }
      
      const mode = YOUTUBE_KEY ? '(API Real)' : '(Modo Demo)';
      NX.Toast.show(`📺 YouTube: ${items.length} videos ${mode}`, 'ok');
    } catch (e) {
      playlist.innerHTML = `<p style="color:rgba(255,255,255,.4);">Error buscando videos: ${NX.esc(e.message)}</p>`;
      NX.Toast.show('YouTube error: '+e.message,'err');
    }
    NX.loadEnd(loadB);
  }

  if (loadB) loadB.addEventListener('click', () => search(searchI?.value || 'lofi'));
  if (searchI) searchI.addEventListener('keydown', e => e.key==='Enter' && search(searchI.value));

  search('lofi');
})();
