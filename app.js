/*
 * GARO XII SIM v3.0 (outcome-linked optional cinematic playback, result-synchronised event progression, hit history, MY95,000 complete) — independent fan prototype, original SVG/CSS visuals.
 * Probability model (published reference specs):
 * Normal: symbols 1/437.49, GARO Charge 1/1749.97 (exclusive outcomes).
 * Symbol: 1500 balls, first battle 50% -> Extreme 7500 battle.
 * Extreme 7500: 50% +7500 and LT / 50% +1500 and normal.
 * LT: 25% +7500 and loop, 51% +1500 and loop, 24% +1500 and normal.
 * 7500 = five 10R payouts (not an extra 1500 on top of 7500).
 */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const KEY = 'garo12-simulator-v1';
  const AUDIO_ON_MIGRATION_KEY = 'garo12-sound-default-on-v1_2';
  const COMPLETE_TARGET = 95000;
  const $el = {
    display:$('display'), reels:$('reels'), focusKicker:$('focusKicker'), focusSub:$('focusSub'),
    extremeModeArt:$('extremeModeArt'),
    banner:$('bannerText'), screenMessage:$('screenMessage'), screenPhase:$('screenPhase'),
    onScreenSpin:$('onScreenSpin'), battleOverlay:$('battleOverlay'), battleEyebrow:$('battleEyebrow'),
    battleTitle:$('battleTitle'), battleSub:$('battleSub'), screenFocus:$('screenFocus'),
    spinLabel:$('spinLabel'), spinSublabel:$('spinSublabel'), spinButton:$('spinButton'),
    soundToggle:$('soundToggle'), soundLabel:$('soundLabel'), spinRate:$('spinRate'),
    probSelect:$('probSelect'), autoToggle:$('autoToggle'), autoText:$('autoText'),
    autoIcon:$('autoIcon'), autoStatus:$('autoStatus'), sparkLayer:$('sparkLayer'),
    machinePayout:$('machinePayout'), impactFlash:$('impactFlash'), toast:$('toast'),
    statusText:$('statusText'), lastReward:$('lastReward'), modeMini:$('modeMini'),
    chart:$('profitChart'), historyList:$('historyList'), historyCount:$('historyCount'),
    netBalls:$('netBalls'), profitDirection:$('profitDirection'), paidBalls:$('paidBalls'),
    spentBalls:$('spentBalls'), totalSpins:$('totalSpins'), currentDry:$('currentDry'),
    totalHits:$('totalHits'), chargeHits:$('chargeHits'), battleEntries:$('battleEntries'),
    ltEntries:$('ltEntries'), currentChain:$('currentChain'), bestChain:$('bestChain'),
    chartMin:$('chartMin'),chartMax:$('chartMax'),
    completeProgress:$('completeProgress'), completeStatus:$('completeStatus'),
    completeFill:$('completeFill'), completeLeft:$('completeLeft'),completeOverlay:$('completeOverlay'),
    completeOverlayMY:$('completeOverlayMY')
  };
  const fresh = () => ({
    totalSpins:0,currentDry:0,totalHits:0,chargeHits:0,battleEntries:0,ltEntries:0,
    currentChain:0,bestChain:0,payout:0,spent:0,mode:'normal',labChain:false,
    speed:'1',rate:17,multiplier:1,sound:true,volume:.7,vibration:true,auto:false,busy:false,
    custom:{read:'default',notice:'off',hold:'default',sword:false,flash:'default'},holds:[],autoHold:false,pendingTurn:null,archiveQueue:[],chainBalls:0,maxChainBalls:0,lastRush:null,detail:null,history:[],hallHits:null,hallSession:null,points:[{x:0,y:0}],lastPayout:0,testEvents:0,
    minNet:0, completed:false,completeAt:null,extremeNotify:'sword',ltPresentation:'modern',videoEnabled:true,officialVideosEnabled:true
  });
  const s = fresh();
  try {
    const stored = JSON.parse(localStorage.getItem(KEY)||'null');
    if (stored && typeof stored==='object') {
      for(const k of Object.keys(fresh())) if(Object.hasOwn(stored,k) && !['auto','busy'].includes(k)) s[k] = stored[k];
    }
    // Enable sound once on the first v1.2 visit, even when v1.1 saved OFF.
    // Subsequent manual ON/OFF preferences remain respected.
    if(localStorage.getItem(AUDIO_ON_MIGRATION_KEY)!=='1'){
      s.sound=true;
      localStorage.setItem(AUDIO_ON_MIGRATION_KEY,'1');
    }
  } catch(e){ s.sound=true; /* storage unavailable; simulation still works */ }
  if(!['normal','battle','lt'].includes(s.mode)) s.mode='normal';
  if(!Number.isFinite(s.rate)||s.rate<5||s.rate>40) s.rate=17;
  if(![1,2,5,10].includes(+s.multiplier)) s.multiplier=1;
  if(!['1','2','4','fast'].includes(String(s.speed))) s.speed='1';
  if(!Array.isArray(s.history)) s.history=[];
  s.hallHits=Array.isArray(s.hallHits)?s.hallHits.slice(-1200):s.history.slice().reverse().filter(h=>['normal','charge','battle','lt'].includes(h.type));
  s.hallSession=s.hallSession||('session-'+Date.now()+'-'+Math.random().toString(36).slice(2));
  if(!Array.isArray(s.points)) s.points=[{x:0,y:0}];
  if(s.points.length<1) s.points=[{x:0,y:0}];
  // Upgrade older saves using their available chart samples; do not reset saved earnings.
  if(!Number.isFinite(s.minNet)) s.minNet=0;
  const oldNet = (Number(s.payout)||0)-(Number(s.spent)||0);
  s.minNet=Math.min(0,s.minNet,oldNet,...s.points.map(p=>Number(p.y)||0));
  s.completed=Boolean(s.completed);
  // A previous version could exceed the threshold without locking. Respect its saved balance.
  if(!s.completed && oldNet-s.minNet>=COMPLETE_TARGET){s.completed=true;s.completeAt=Date.now();}

  s.volume=Number.isFinite(s.volume)?Math.min(1,Math.max(0,s.volume)):.7;
  if(!['sword','shindai'].includes(s.extremeNotify))s.extremeNotify='sword';
  if(!['modern','classic','vfog'].includes(s.ltPresentation))s.ltPresentation='modern';
  s.vibration=s.vibration!==false;
  s.videoEnabled=s.videoEnabled!==false;
  s.officialVideosEnabled=s.officialVideosEnabled!==false;
  const CUSTOM_DEFAULT={read:'default',notice:'off',hold:'default',sword:false,flash:'default'};
  s.custom={...CUSTOM_DEFAULT,...(s.custom||{})};
  const validCustom={read:['default','chance','big','hot','none'],notice:['off','saki','atsu','celebrate'],hold:['default','both','sword','garo'],flash:['default','more','none']};
  for(const [k,values] of Object.entries(validCustom))if(!values.includes(s.custom[k]))s.custom[k]=CUSTOM_DEFAULT[k];
  s.custom.sword=s.custom.sword===true;
  s.holds=Array.isArray(s.holds)?s.holds.filter(h=>h&&['symbol','charge','miss'].includes(h.roll)&&h.multiplier===Number(s.multiplier)&&Array.isArray(h.cues)).slice(0,4):[];
  const blankDetail=()=>({normal:0,symbol:0,charge:0,firstTry:0,firstWin:0,extTry:0,extWin:0,ltTry:0,ltKeep:0,lt7500:0,paid:0,spent:0,reach:{},cue:{},bins:{}});
  const blankStats=()=>({since:new Date().toISOString(),live:blankDetail(),batch:blankDetail(),test:blankDetail()});
  if(!s.detail?.live||!s.detail?.batch||!s.detail?.test)s.detail=blankStats();
  s.archiveQueue=Array.isArray(s.archiveQueue)?s.archiveQueue:[];
  // v2.8: retire the manual/automatic hold UI. Keep already drawn legacy holds until consumed.
  s.autoHold=false;
  let transactionBase=null,turnPlan=null,recovering=false,batchActive=false,archiveDb=null,archiveWriting=false;
  s.auto=false;s.busy=false;
  let interval=null,autoTimer=null,toastTimer=null,audioCtx=null;
  // Temporary UI state only: a real draw/CHARGE ended autoplay and awaits a manual turn.
  let autoStoppedByHit=false;
  let autoStopReason='';
  let chartRAF=0,hallDate='session',hallList=false,hallTab='history',hallPage=0,hallArchive=[],hallZoom=false,hallChartCoords=[];
  const fmt = n => Math.round(n).toLocaleString('ko-KR');
  const randInt = (min,max) => Math.floor(Math.random()*(max-min+1))+min;
  const wait = time => new Promise(r=>setTimeout(r,time));
  const tempo = ms => recovering||s.speed==='fast' ? Math.max(14,Math.min(35,ms/40)) : ms/Number(s.speed);


  const pick = arr => arr[randInt(0,arr.length-1)];
  const posterFile = key => window.GARO_EVENT_POSTERS?.[key] || null;
  const EVENT_KEYS = ['normal_background','preview_hold','preview_knight','reach_story','reach_flash','reach_2d','reach_song','reach_drive','reach_sword','reach_garosp','reach_amamiya','reach_full','charge','bigwin','first_battle','extreme_mode','extreme_shindai','battle_success','battle_fail','lt_ready_modern','lt_ready_classic','lt_ready_vfog','lt_7500','lt_1500','lt_end'];

  // v2.1: independent media sequencer. Media NEVER decides a win or changes a payout.
  // Assets belong to their uploader; no footage from other simulators is embedded.
  const VIDEO_DB_NAME='garo12-scene-videos-v21';
  const VIDEO_DB_STORE='scene_media';
  const VIDEO_URL_KEY='garo12-scene-video-urls-v21';
  const localVideoUrls={};
  const importedVideoUrls={};
  const videoSourceLabels={};
  let videoDb=null,videoPlayerEnd=null,videoPushRelease=null,videoPushTimer=null;
  const pendingVideoSaves=new Map();
  let videoPushPending=false,videoNowKey='',videoSceneIsPreview=false;
  let turnClipsSeen=new Set();
  const videoElement=$('sceneVideo');
  const videoLayer=$('sceneVideoLayer');
  const videoStatus=$('sceneVideoStatus');
  const videoSkip=$('sceneVideoSkip');
  const videoPush=$('sceneVideoPush');
  const videoProg=$('sceneVideoProgress');
  const videoInlineDemo=window.GARO_INLINE_VIDEO_DEMOS||{};

  // Public official/site-hosted YouTube embeds only. Nothing downloaded or reuploaded.
  // Chapters grounded in the published 2025-08-01 ニコナナ walkthrough timestamps.
  // Avoid wrong-result playback: certain scenes are permitted ONLY for symbol wins.
  const PUBLIC_YOUTUBE_SCENES=Object.freeze({
    reach_story:{id:'Udwb4NLR7LM',start:12,end:35,title:'牙狼連続予告 · ニコナナ 해설'},
    reach_flash:{id:'Udwb4NLR7LM',start:47,end:58,title:'C.F.O.G. 예고 · ニコナナ 해설'},
    reach_garosp:{id:'R8fdCbHz5u0',start:0,end:26,title:'牙狼SPリーチ · Pachibee 제공',hitOnly:true},
    reach_amamiya:{id:'9KdZfVrDasA',start:0,end:26,title:'雨宮SP 鵺 · Pachibee 제공',hitOnly:true},
    bigwin:{id:'Udwb4NLR7LM',start:232,end:246,title:'BATTLE BONUS · 니코나나 실기'},
    first_battle:{id:'TUssmj7XAW4',start:0,end:25,title:'初当り / 極限7500 · Pachibee',introOnly:true},
    extreme_mode:{id:'fp7ZtFvAm2E',start:0,end:26,title:'극한7500 牙狼剣告知 · 산세이 공식'},
    battle_success:{id:'Mxp71KdkV6s',start:0,end:27,title:'7,500발 획득 · 산세이 공식'},
    lt_ready_modern:{id:'Udwb4NLR7LM',start:482,end:502,title:'魔戒CHANCE 모던 · ニコナナ'},
    lt_ready_classic:{id:'Udwb4NLR7LM',start:571,end:591,title:'魔戒CHANCE 클래식 · ニコナナ'},
    lt_ready_vfog:{id:'Udwb4NLR7LM',start:666,end:684,title:'魔戒CHANCE V.F.O.G. · ニコナナ'},
    lt_7500:{id:'Mxp71KdkV6s',start:0,end:27,title:'LT 7,500발 · 산세이 공식'}
  });
  // Public chapter boundaries: Niconana's 2025-08-01 description lists
  // 01:22 Gai, 02:28 Nue, 03:52 bonus. Keep these clips symbol-only.
  const REACH_KEYS=new Set(['reach_2d','reach_song','reach_drive','reach_sword','reach_garosp','reach_amamiya','reach_full']);
  const REACH_ALTERNATES=Object.freeze({
    reach_garosp:[{id:'Udwb4NLR7LM',start:82,end:148,title:'牙狼SP 心滅ガイ · ニコナナ',hitOnly:true}],
    reach_amamiya:[{id:'Udwb4NLR7LM',start:148,end:232,title:'雨宮SP 鵺 · ニコナナ',hitOnly:true}]
  });
  const RESULT_VIDEO_KEYS=new Set(['normal_background','charge',...REACH_KEYS,'first_battle','extreme_mode','extreme_shindai','battle_success','battle_fail','lt_ready_modern','lt_ready_classic','lt_ready_vfog','lt_7500','lt_1500','lt_end']);
  const resultKinds=key=>key==='normal_background'?['intro']:key==='charge'?['win']:REACH_KEYS.has(key)?(key==='reach_full'?['symbol']:['symbol','miss','intro']):key.startsWith('lt_ready_')?['lt7500','lt1500','ltend','intro']:['win','loss','intro'];
  const REACH_CLIP_KEY='garo12-reach-clips-v25';
  const reachClips={};
  function parseReachClip(line){
    const [raw,a,b,c,...rest]=line.trim().split(/\s+/);
    let id=raw;
    if(!/^[A-Za-z0-9_-]{11}$/.test(id)){
      try{const u=new URL(raw);if(u.protocol!=='https:')return null;
        if(u.hostname==='youtu.be')id=u.pathname.split('/')[1];
        else if(['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname))id=u.searchParams.get('v')||(/^\/(?:shorts|embed)\//.test(u.pathname)?u.pathname.split('/')[2]:'');
        else return null;
      }catch(e){return null;}
    }
    const start=Number(a),end=Number(b);
    if(rest.length||!a||!b||!(/^[A-Za-z0-9_-]{11}$/.test(id))||!Number.isFinite(start)||!Number.isFinite(end)||start<0||end<=start||end-start>180||end>86400)return null;
    const cue=c===undefined?null:Number(c);
    if(c!==undefined&&(!Number.isFinite(cue)||cue<start||cue>=end))return null;
    return {id,start,end,cue,title:'사용자 등록 연출'};
  }
  try{const saved=JSON.parse(localStorage.getItem(REACH_CLIP_KEY)||'{}');
    for(const key of RESULT_VIDEO_KEYS)for(const outcome of resultKinds(key)){
      const slot=key+':'+outcome;
      if(key==='reach_full'&&outcome!=='symbol')continue;
      if(Array.isArray(saved[slot]))reachClips[slot]=saved[slot].slice(0,12).map(v=>parseReachClip(v.id+' '+v.start+' '+v.end+(v.cue==null?'':' '+v.cue))).filter(Boolean);
    }
  }catch(e){}
  const youtubeHost=$('sceneYouTubeHost');
  const youtubeSource=$('sceneYouTubeOpen');
  const youtubeMuteButton=$('sceneYouTubeSound');
  let youtubePlayer=null, youtubeAPIPromise=null, youtubeRetryAt=0;
  function syncVideoSound(){
    videoElement.volume=s.volume;videoElement.muted=!s.sound;
    try{if(youtubePlayer){youtubePlayer.setVolume(Math.round(s.volume*100));if(s.sound)youtubePlayer.unMute();else youtubePlayer.mute();youtubeMuteButton.hidden=!s.sound;youtubeMuteButton.textContent=youtubePlayer.isMuted()?'🔊 소리 켜기':'🔇 음소거';}}catch(e){}
  }
  function officialScene(key,outcome){
    if(!s.officialVideosEnabled)return null;
    const v=PUBLIC_YOUTUBE_SCENES[key];
    if(REACH_KEYS.has(key)){
      const kind=outcome==='miss'?'miss':outcome==='intro'?'intro':'symbol';
      if(key==='reach_full'&&kind!=='symbol')return null;
      const pool=[...(reachClips[key+':'+kind]||[])];
      if(kind==='symbol'){if(v)pool.push(v);pool.push(...(REACH_ALTERNATES[key]||[]));}
      if(kind==='symbol'||kind==='miss')pool.push(...(reachClips[key+':intro']||[]));
      return pool.length?pool[Math.floor(Math.random()*pool.length)]:null;
    }
    if(RESULT_VIDEO_KEYS.has(key)){
      const kind=outcome||'preview';
      const pool=[...(reachClips[key+':'+kind]||[])];
      if(v&&((kind==='win'&&['first_battle','extreme_mode','battle_success','lt_7500'].includes(key))||kind==='preview'))pool.push(v);
      return pool.length?pool[Math.floor(Math.random()*pool.length)]:null;
    }
    if(!v)return null;
    if(v.hitOnly && outcome==='miss')return null;
    return v;
  }
  function ensureYouTubeAPI(){
    if(window.YT && typeof window.YT.Player==='function')return Promise.resolve(window.YT);
    if(Date.now()<youtubeRetryAt)return Promise.resolve(null);
    if(youtubeAPIPromise)return youtubeAPIPromise;
    youtubeAPIPromise=new Promise(resolve=>{
      let settled=false;
      let timer=null;
      const done=v=>{if(settled)return;settled=true;clearTimeout(timer);if(!v)script.remove();if(window.onYouTubeIframeAPIReady===ready)window.onYouTubeIframeAPIReady=previous;resolve(v);};
      const previous=window.onYouTubeIframeAPIReady;
      const ready=()=>{try{if(typeof previous==='function')previous();}catch(e){}done(window.YT?.Player?window.YT:null);};
      window.onYouTubeIframeAPIReady=ready;
      const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';
      script.async=true;script.onerror=()=>done(null);document.head.appendChild(script);
      timer=setTimeout(()=>done(window.YT?.Player?window.YT:null),8500);
    }).then(yt=>{if(!yt){youtubeAPIPromise=null;youtubeRetryAt=Date.now()+20000;}return yt;});
    return youtubeAPIPromise;
  }
  async function playOfficialYouTube(key,meta,{preview=false,push=false}={}){
    if(!youtubeHost)return false;
    stopSceneVideo();
    videoNowKey=key;videoSceneIsPreview=preview;
    videoLayer.hidden=false; videoElement.hidden=true;
    videoLayer.style.opacity='0';videoLayer.style.transition='opacity 180ms ease';
    youtubeHost.hidden=false;youtubeSource.hidden=false;
    youtubeMuteButton.hidden=!s.sound;
    youtubeSource.href=`https://www.youtube.com/watch?v=${meta.id}&t=${meta.start}s`;
    videoStatus.textContent='실기영상 · '+meta.title;
    youtubeMuteButton.textContent='🔊 소리 켜기';
    videoProg.style.width='0%';videoPush.hidden=true;
    return new Promise(resolve=>{
      let done=false,player=null,timeout=null,startTimeout=null,pushMonitor=null,pushFired=false,reachCueFired=false,lastTime=-1,lastProgress=Date.now(),mutedRetry=false,hasPlayed=false;
      const retryMuted=()=>{if(done||hasPlayed||mutedRetry)return;mutedRetry=true;try{player.mute();player.playVideo();videoStatus.textContent='실기영상 · '+meta.title+' · 자동 소리 차단 (소리 켜기 가능)';youtubeMuteButton.textContent='🔊 소리 켜기';}catch(e){cleanup(false);}clearTimeout(startTimeout);startTimeout=setTimeout(()=>cleanup(false),7000);};
      const cleanup=success=>{
        if(done)return;done=true;
        clearInterval(timeout);clearTimeout(startTimeout);clearInterval(pushMonitor);
        if(videoPushTimer){clearTimeout(videoPushTimer);videoPushTimer=null;}
        videoPushRelease=null;
        if(videoPlayerEnd===cleanup)videoPlayerEnd=null;
        videoPush.hidden=true;videoPushPending=false;videoPushRelease=null;
        youtubeMuteButton.hidden=true;youtubeSource.hidden=true;
        // Keep the original, licensed host as a YouTube iframe; do not extract bytes.
        try{player?.destroy?.();}catch(e){}
        if(youtubePlayer===player)youtubePlayer=null;
        youtubeHost.replaceChildren();youtubeHost.hidden=true;
        videoLayer.hidden=true;videoNowKey='';videoSceneIsPreview=false;
        videoElement.hidden=false;
        resolve(success);
      };
      videoPlayerEnd=cleanup;
      startTimeout=setTimeout(()=>cleanup(false),13000);
      ensureYouTubeAPI().then(YT=>{
        if(done)return;
        if(!YT?.Player){cleanup(false);return;}
        const mount=document.createElement('div');mount.id='garo22YouTubePlayer';
        youtubeHost.replaceChildren(mount);
        try{
          player=new YT.Player(mount,{
            width:'100%',height:'100%',videoId:meta.id,
            playerVars:{autoplay:1,controls:1,playsinline:1,rel:0,start:meta.start,end:meta.end,
              origin:location.origin,enablejsapi:1,iv_load_policy:3},
            events:{
              onReady:e=>{
                if(done)return;
                try{
                  e.target.setVolume(Math.round(s.volume*100));
                  if(s.sound)e.target.unMute();else e.target.mute();
                  e.target.playVideo();
                  if(typeof e.target.setPlaybackRate==='function')
                    e.target.setPlaybackRate(Math.min(2,mediaSpeed()));
                  videoStatus.textContent='실기영상 · '+meta.title;
                  youtubeMuteButton.textContent=s.sound?'🔇 음소거':'🔊 소리 켜기';
                  clearTimeout(startTimeout);
                  startTimeout=setTimeout(()=>{if(s.sound&&!mutedRetry)retryMuted();else cleanup(false);},3500);
                  timeout=setInterval(()=>{
                    if(done)return;
                    try{
                      const t=player.getCurrentTime();
                      if(t>=meta.end-.15){cleanup(true);return;}
                      if(!preview&&!reachCueFired&&meta.cue!=null&&t>=meta.cue){reachCueFired=true;vibrate(HAPTICS.strong);}
                      videoProg.style.width=Math.max(0,Math.min(100,100*(t-meta.start)/Math.max(1,meta.end-meta.start)))+'%';
                      if(Math.abs(t-lastTime)>.05||videoPushPending){lastTime=t;lastProgress=Date.now();}
                      if(Date.now()-lastProgress>15000)cleanup(false);
                    }catch(e){cleanup(false);}
                  },250);
                }catch(e){cleanup(false);}
              },
              onStateChange:e=>{
                if(done)return;
                if(e.data===1){
                  hasPlayed=true;clearTimeout(startTimeout);videoLayer.style.opacity='1';
                  try{youtubeMuteButton.textContent=player.isMuted()?'🔊 소리 켜기':'🔇 음소거';}catch(e){}
                  if(push&&!pushFired&&!pushMonitor)pushMonitor=setInterval(()=>{
                    if(done||pushFired||!player||typeof player.getCurrentTime!=='function')return;
                    try{
                      const fraction=(player.getCurrentTime()-meta.start)/Math.max(1,meta.end-meta.start);
                      if(fraction<.63)return;
                      pushFired=true;clearInterval(pushMonitor);pushMonitor=null;
                      player.pauseVideo();videoPushPending=true;videoPush.hidden=false;
                      videoStatus.textContent='PUSH! · 검 버튼 또는 화면 PUSH';
                      videoPushRelease=()=>{
                        videoPushPending=false;videoPush.hidden=true;
                        videoStatus.textContent='실기영상 · '+meta.title;
                        try{player.playVideo()}catch(e){}
                      };
                      videoPushTimer=setTimeout(endPushGate,4200);
                    }catch(e){}
                  },180);
                }
                if(e.data===0){cleanup(true);}
              },
              onAutoplayBlocked:()=>{if(!hasPlayed&&s.sound&&!mutedRetry)retryMuted();else if(!hasPlayed)cleanup(false);},
              onError:()=>cleanup(false)
            }
          });
          youtubePlayer=player;
        }catch(e){cleanup(false);}
      }).catch(()=>cleanup(false));
    });
  }
  youtubeMuteButton?.addEventListener('click',()=>{
    if(!s.sound||!youtubePlayer)return;
    try{
      if(youtubePlayer.isMuted?.()){
        youtubePlayer.unMute();youtubePlayer.setVolume(Math.round(s.volume*100));youtubePlayer.playVideo();
        youtubeMuteButton.textContent='🔇 음소거';
      }else{
        youtubePlayer.mute();youtubeMuteButton.textContent='🔊 소리 켜기';
      }
    }catch(e){}
  });

  try{
    const storedLinks=JSON.parse(localStorage.getItem(VIDEO_URL_KEY)||'{}');
    for(const [k,v] of Object.entries(storedLinks)){
      if(EVENT_KEYS.includes(k)&&typeof v==='string'&&v.length<1024)localVideoUrls[k]=v;
    }
  }catch(e){}
  const safeMediaUrl=value=>{
    const src=(value||'').trim();
    if(!src||src.length>1024||/^(?:javascript|data|blob|file):/i.test(src))return null;
    if(/^(?:https?:)?\/\//i.test(src)){
      try{const u=new URL(src,location.href);if(!['https:','http:'].includes(u.protocol))return null;return u.href;}
      catch(e){return null;}
    }
    if(src.includes('\\')||src.startsWith('/')||src.includes('..'))return null;
    return src;
  };
  function sceneVideoSource(key){
    if(importedVideoUrls[key])return importedVideoUrls[key];
    if(localVideoUrls[key])return localVideoUrls[key];
    // The user can publish licensed clips into their own GitHub repository and map
    // them in window.GARO_VIDEO_MAP inside index.html (example: "videos/charge.mp4").
    const mapped=window.GARO_VIDEO_MAP?.[key];
    if(mapped&&safeMediaUrl(mapped))return safeMediaUrl(mapped);
    return videoInlineDemo[key]||'';
  }
  function videoStatusLabel(key){
    if(importedVideoUrls[key])return '브라우저 등록 영상';
    if(localVideoUrls[key])return '연결된 영상 URL';
    if(window.GARO_VIDEO_MAP?.[key])return 'GitHub 연출 영상';
    if(REACH_KEYS.has(key)){const hit=(reachClips[key+':symbol']||[]).length+(PUBLIC_YOUTUBE_SCENES[key]?1:0)+(REACH_ALTERNATES[key]||[]).length,miss=(reachClips[key+':miss']||[]).length,intro=(reachClips[key+':intro']||[]).length;if(hit||miss||intro)return '유튜브 · 당첨 '+hit+' / 실패 '+miss+' / 공통 '+intro;}
    if(RESULT_VIDEO_KEYS.has(key)&&resultKinds(key).some(k=>(reachClips[key+':'+k]||[]).length))return '결과별 유튜브 등록 영상';
    if(officialScene(key))return '유튜브 실기영상 (외부 재생)';
    if(videoInlineDemo[key])return '내장 데모 영상';
    return '영상 없음 · 기존 이미지 컷신';
  }
  function mediaSpeed(){return s.speed==='fast'?8:Math.max(1,Math.min(4,Number(s.speed)||1));}
  function endPushGate(){
    if(videoPushTimer){clearTimeout(videoPushTimer);videoPushTimer=null;}
    if(videoPushRelease){const resume=videoPushRelease;videoPushRelease=null;resume();}
    videoPushPending=false;
    videoPush.hidden=true;
  }
  function consumeScenePush(){
    if(!videoPushPending)return false;
    flash();audio('tap');vibrate([60,30,90]);
    endPushGate();
    return true;
  }
  function stopSceneVideo(){
    if(videoPlayerEnd){const done=videoPlayerEnd;videoPlayerEnd=null;done(false);}
    else{
      endPushGate();videoElement.pause();videoElement.removeAttribute('src');
      videoElement.load();videoLayer.hidden=true;videoNowKey='';
      if(youtubePlayer){try{youtubePlayer.destroy()}catch(e){}youtubePlayer=null;}
      if(youtubeHost){youtubeHost.replaceChildren();youtubeHost.hidden=true;}
    }
  }
  // If a clip exists, play it all the way through unless the user chooses SKIP.
  // If loading fails or the browser rejects playback, use the image scene instead.
  async function playSceneVideo(key,{push=false,preview=false,outcome=null}={}){
    if(recovering||!s.videoEnabled||s.speed==='fast'||navigator.onLine===false)return false;
    // Untagged external SP clips may show a contradictory result. They remain
    // available in preview, but live SP playback uses outcome-tagged clips.
    const liveReach=RESULT_VIDEO_KEYS.has(key)&&!preview;
    const canUseOfficial=liveReach||(!importedVideoUrls[key]&&!localVideoUrls[key]&&!window.GARO_VIDEO_MAP?.[key]);
    const official=canUseOfficial?officialScene(key,outcome):null;
    const src=official?'':liveReach&&key!=='charge'&&key!=='normal_background'?'':sceneVideoSource(key);
    if(!official&&!src)return false;
    // A win may show the same result card twice (judgement -> payout), but the
    // same clip should play only once within one draw. Next draws start fresh.
    const clipKey=key+':'+(outcome||'default');
    if(!preview && turnClipsSeen.has(clipKey))return false;
    if(!preview)turnClipsSeen.add(clipKey);
    if(official)return playOfficialYouTube(key,official,{push,preview});
    stopSceneVideo();
    videoNowKey=key;videoSceneIsPreview=preview;
    videoLayer.hidden=false;videoLayer.style.opacity='0';videoLayer.style.transition='opacity 180ms ease';
    videoElement.onplaying=()=>{videoLayer.style.opacity='1';};
    videoStatus.textContent='VIDEO · '+(labelScene(key)||key);
    videoPush.hidden=true;videoProg.style.width='0%';
    videoElement.muted=!s.sound;
    videoElement.volume=s.volume;
    videoElement.playbackRate=mediaSpeed();
    videoElement.preload='auto';
    videoElement.src=src;
    videoElement.load();
    return new Promise(resolve=>{
      let finished=false,timeout=null,raf=0,pushStarted=false,reachCueFired=false,lastTime=-1,lastProgress=Date.now();
      const cleanup=result=>{
        if(finished)return;
        finished=true;
        clearInterval(timeout);cancelAnimationFrame(raf);
        endPushGate();
        videoElement.onended=null;videoElement.onerror=null;videoElement.onplaying=null;
        videoElement.onloadedmetadata=null;
        videoElement.pause();videoElement.removeAttribute('src');videoElement.load();
        videoLayer.hidden=true;videoNowKey='';videoSceneIsPreview=false;
        if(videoPlayerEnd===cleanup)videoPlayerEnd=null;
        resolve(result);
      };
      videoPlayerEnd=cleanup;
      const gatePush=()=>{
        if(!push||pushStarted||videoPushPending||!videoElement.duration)return;
        if(videoElement.currentTime<videoElement.duration*.60)return;
        pushStarted=true;videoPushPending=true;
        videoElement.pause();videoPush.hidden=false;
        videoStatus.textContent='PUSH! · 검 버튼 또는 화면 버튼';
        videoPushRelease=()=>{
          videoPushPending=false;videoPush.hidden=true;
          videoStatus.textContent='VIDEO · '+(labelScene(key)||key);
          const p=videoElement.play();if(p?.catch)p.catch(()=>cleanup(false));
        };
        // Never block a simulated outcome indefinitely. Still allow manual PUSH.
        videoPushTimer=setTimeout(endPushGate,4200);
      };
      const tick=()=>{
        if(finished)return;
        const d=Number(videoElement.duration)||0;
        videoProg.style.width=d?Math.min(100,100*videoElement.currentTime/d).toFixed(1)+'%':'0%';
        // No arbitrary percentage-based vibration for untagged video.
        gatePush();
        raf=requestAnimationFrame(tick);
      };
      videoElement.onended=()=>cleanup(true);
      videoElement.onerror=()=>cleanup(false);
      videoElement.onloadedmetadata=()=>{
        videoElement.playbackRate=mediaSpeed();
        lastProgress=Date.now();
      };
      timeout=setInterval(()=>{
        if(finished)return;
        const t=videoElement.currentTime;
        if(Math.abs(t-lastTime)>.05||videoPushPending){lastTime=t;lastProgress=Date.now();}
        if(Date.now()-lastProgress>15000)cleanup(false);
      },250);
      raf=requestAnimationFrame(tick);
      const attempt=videoElement.play();
      if(attempt?.catch)attempt.catch(async()=>{
        if(finished)return;
        // Audio autoplay can be blocked; retry muted before falling back to the poster.
        videoElement.muted=true;
        try{await videoElement.play();}catch(e){cleanup(false);}
      });
    });
  }
  function installReachClipControls(){
    const dialog=$('videoDialog');if(!dialog||$('reachClipPanel'))return;
    const panel=document.createElement('section');panel.id='reachClipPanel';panel.style.cssText='margin:12px 0;padding:12px;border:1px solid #bca46b66;border-radius:10px;display:grid;gap:8px;';
    const heading=document.createElement('b');heading.textContent='SP · RUSH 영상 결과별 등록 (v2.6)';panel.append(heading);
    const note=document.createElement('small');note.textContent='한 줄에 YouTube URL/ID 시작초 종료초 [진동시점 초] 입력 (최대 12개). 실제 결과와 일치하는 영상만 등록. 공통은 당락 전 구간만.';panel.append(note);
    const type=document.createElement('select');type.id='reachClipOutcome';
    for(const [v,t] of [['symbol','당첨 전용'],['miss','미당첨 전용'],['win','승리·지속 전용'],['loss','패배·종료 전용'],['lt7500','LT 7500 전용'],['lt1500','LT 1500 지속 전용'],['ltend','LT 종료 전용'],['intro','공통 · 당락 전']]){const op=document.createElement('option');op.value=v;op.textContent=t;type.append(op);}panel.append(type);
    const input=document.createElement('textarea');input.id='reachClipInput';input.rows=3;input.placeholder='YouTube URL 12 35';input.style.cssText='width:100%;box-sizing:border-box;';panel.append(input);
    const status=document.createElement('small');status.id='reachClipStatus';panel.append(status);
    function load(){
      const key=$('videoSceneSelect').value;
      panel.hidden=!RESULT_VIDEO_KEYS.has(key);panel.style.display=panel.hidden?'none':'grid';
      const allowed=resultKinds(key);for(const op of type.options){op.disabled=!allowed.includes(op.value);op.hidden=op.disabled;}
      if(!allowed.includes(type.value))type.value=allowed[0];
      input.value=(reachClips[key+':'+type.value]||[]).map(v=>v.id+' '+v.start+' '+v.end+(v.cue==null?'':' '+v.cue)).join('\n');
      status.textContent='등록 영상 '+(reachClips[key+':'+type.value]||[]).length+'개 · 기본 제공 영상은 별도 유지';
    }
    type.addEventListener('change',load);$('videoSceneSelect').addEventListener('change',load);
    const save=document.createElement('button');save.type='button';save.textContent='SP 영상 목록 저장';save.addEventListener('click',()=>{
      const key=$('videoSceneSelect').value,kind=type.value;
      if(!RESULT_VIDEO_KEYS.has(key)||!resultKinds(key).includes(kind))return;
      const lines=input.value.split(/\n/).map(v=>v.trim()).filter(Boolean),clips=lines.map(parseReachClip);
      if(lines.length>12||clips.some(v=>!v)){status.textContent='입력 오류 · URL/ID 시작 초 종료 초 · 최대 12개, 구간 최대 180초';return;}
      reachClips[key+':'+kind]=clips;
      try{localStorage.setItem(REACH_CLIP_KEY,JSON.stringify(reachClips));}catch(e){status.textContent='저장 실패 · 현재 탭에만 적용';return;}
      load();refreshVideoDialog();toast('SP 영상 목록 저장');
    });panel.append(save);
    const test=document.createElement('button');test.type='button';test.textContent='선택한 결과 영상 테스트';test.addEventListener('click',async()=>{
      if(s.busy){toast('플레이 종료 후 테스트하세요.');return;}
      const key=$('videoSceneSelect').value,meta=officialScene(key,type.value);
      if(!meta){status.textContent='해당 결과 영상 없음 또는 공개 실기영상 OFF';return;}
      closeVideoDialog();showEventArt(key);
      if(!await playOfficialYouTube(key,meta,{preview:true})){toast('재생 실패 · 영상 설정을 확인하세요.');await wait(1300);}
      if(!s.busy)syncIdleEventArt();
    });panel.append(test);
    const sources=document.createElement('details');const summary=document.createElement('summary');summary.textContent='공개 실기영상 후보 · 구간 확인 후 등록';sources.append(summary);
    for(const [title,id] of [['C.F.O.G. 선읽기 · 산세이 공식','k4ZiBwPo4iA'],['심대원 고지 · 산세이 공식','WC3ywhOvHuM'],['검무 SP 포함 미션 영상 · 산세이 공식','GfXlGjCh01I']]){
      const a=document.createElement('a');a.href='https://www.youtube.com/watch?v='+id;a.textContent=title;a.target='_blank';a.rel='noopener noreferrer';a.style.display='block';sources.append(a);
    }
    const chargeSource=document.createElement('a');chargeSource.href='https://www.pachibee.jp/machines/about/125070002';chargeSource.textContent='GARO CHARGE 2R 공식 기종 자료 · 영상 구간 미확인';chargeSource.target='_blank';chargeSource.rel='noopener noreferrer';sources.append(chargeSource);
    const ltSource=document.createElement('a');ltSource.href='https://www.pachibee.jp/machines/movie/125070002';ltSource.textContent='파치비 실기 영상 목록';ltSource.target='_blank';ltSource.rel='noopener noreferrer';sources.append(ltSource);panel.append(sources);
    $('videoUrlInput').parentElement.insertAdjacentElement('afterend',panel);load();
  }
  function refreshVideoDialog(){
    const key=$('videoSceneSelect').value;
    $('videoSlotStatus').textContent=`${labelScene(key)} · ${videoStatusLabel(key)}`;
    $('videoUrlInput').value=localVideoUrls[key]||'';
    $('videoEnabledCheck').checked=s.videoEnabled;
    $('officialVideosEnabledCheck').checked=s.officialVideosEnabled;
    $('videoCount').textContent=`${EVENT_KEYS.filter(k=>importedVideoUrls[k]||localVideoUrls[k]||window.GARO_VIDEO_MAP?.[k]||officialScene(k)||videoInlineDemo[k]||(RESULT_VIDEO_KEYS.has(k)&&resultKinds(k).some(o=>(reachClips[k+':'+o]||[]).length))).length} / ${EVENT_KEYS.length} 연결`;
  }
  function openVideoDialog(){
    installReachClipControls();refreshVideoDialog();
    const d=$('videoDialog');if(d.showModal&&!d.open)d.showModal();else d.setAttribute('open','');
  }
  function closeVideoDialog(){
    const d=$('videoDialog');if(d.close)d.close();else d.removeAttribute('open');
    if(videoSceneIsPreview)stopSceneVideo();
  }
  function attachImportedVideo(key,blob,save=true){
    if(!EVENT_KEYS.includes(key)||!(blob instanceof Blob))return;
    if(importedVideoUrls[key])URL.revokeObjectURL(importedVideoUrls[key]);
    importedVideoUrls[key]=URL.createObjectURL(blob);
    if(save){
      if(!videoDb)pendingVideoSaves.set(key,blob);
      else{
        try{const t=videoDb.transaction(VIDEO_DB_STORE,'readwrite');t.objectStore(VIDEO_DB_STORE).put(blob,key);
          t.onerror=()=>toast('영상 저장 실패 · 브라우저 저장공간을 확인해주세요.');}
        catch(e){toast('영상 저장 오류');}
      }
    }
    refreshVideoDialog();
  }
  function initVideoDB(){
    if(!('indexedDB'in window))return;
    try{
      const r=indexedDB.open(VIDEO_DB_NAME,1);
      r.onupgradeneeded=()=>r.result.createObjectStore(VIDEO_DB_STORE);
      r.onsuccess=()=>{
        videoDb=r.result;
        const t=videoDb.transaction(VIDEO_DB_STORE,'readonly');
        EVENT_KEYS.forEach(key=>{
          const q=t.objectStore(VIDEO_DB_STORE).get(key);
          q.onsuccess=()=>{
            if(pendingVideoSaves.has(key))return;
            if(q.result instanceof Blob)attachImportedVideo(key,q.result,false);
          };
        });
        if(pendingVideoSaves.size){
          try{
            const pendingTx=videoDb.transaction(VIDEO_DB_STORE,'readwrite');
            for(const [key,blob] of pendingVideoSaves)pendingTx.objectStore(VIDEO_DB_STORE).put(blob,key);
            pendingTx.oncomplete=()=>pendingVideoSaves.clear();
            pendingTx.onerror=()=>toast('영상 저장공간을 확인해주세요.');
          }catch(e){}
        }
      };
    }catch(e){}
  }
  $('videoSettings').addEventListener('click',openVideoDialog);
  $('videoDialogClose').addEventListener('click',closeVideoDialog);
  $('videoSceneSelect').addEventListener('change',refreshVideoDialog);
  $('officialVideosEnabledCheck').addEventListener('change',e=>{
    s.officialVideosEnabled=e.target.checked;storage();refreshVideoDialog();
    toast(s.officialVideosEnabled?'공개 실기영상 ON · YouTube 네트워크 필요':'공개 실기영상 OFF · 기존 데모/이미지 사용');
  });
  $('videoEnabledCheck').addEventListener('change',e=>{
    s.videoEnabled=e.target.checked;storage();refreshVideoDialog();
    if(!s.videoEnabled)stopSceneVideo();
    toast(s.videoEnabled?'영상 연출 ON':'이미지 컷신 모드');
  });
  $('videoFileInput').addEventListener('change',e=>{
    const file=e.target.files?.[0];e.target.value='';if(!file)return;
    if(!/^video\//.test(file.type)&&!/\.(mp4|webm|ogv)$/i.test(file.name)){
      toast('MP4 / WebM / OGV 영상만 연결할 수 있습니다.');return;
    }
    if(file.size>75*1024*1024){toast('파일당 75MB 이하 권장 · 압축 후 다시 등록해주세요.');return;}
    attachImportedVideo($('videoSceneSelect').value,file,true);
    toast('영상 연결 완료 · 이 브라우저에 저장');
  });
  $('videoLinkSave').addEventListener('click',()=>{
    const key=$('videoSceneSelect').value;
    const entered=$('videoUrlInput').value;
    if(!entered.trim()){delete localVideoUrls[key];}
    else{
      const safe=safeMediaUrl(entered);
      if(!safe){toast('URL 형식을 확인해주세요. HTTPS 또는 상대경로만 가능합니다.');return;}
      localVideoUrls[key]=safe;
    }
    try{localStorage.setItem(VIDEO_URL_KEY,JSON.stringify(localVideoUrls));}catch(e){}
    refreshVideoDialog();toast('영상 경로 저장');
  });
  $('videoRemove').addEventListener('click',()=>{
    const key=$('videoSceneSelect').value;
    if(importedVideoUrls[key]){URL.revokeObjectURL(importedVideoUrls[key]);delete importedVideoUrls[key];}
    delete localVideoUrls[key];pendingVideoSaves.delete(key);
    try{localStorage.setItem(VIDEO_URL_KEY,JSON.stringify(localVideoUrls));}catch(e){}
    if(videoDb){try{videoDb.transaction(VIDEO_DB_STORE,'readwrite').objectStore(VIDEO_DB_STORE).delete(key);}catch(e){}}
    refreshVideoDialog();toast('연결 해제 · 기본 컷신으로 복귀');
  });
  $('videoTest').addEventListener('click',async()=>{
    if(s.busy){toast('플레이 연출 종료 후 미리볼 수 있습니다.');return;}
    const key=$('videoSceneSelect').value;
    closeVideoDialog(); // The dialog must not block SKIP/PUSH on the video beneath it.
    showEventArt(key);
    const success=await playSceneVideo(key,{preview:true,push:false});
    if(!success){
      toast('영상 없음/재생 불가 · 이미지 컷신 표시');
      // Allow the image fallback to be seen before restoring the idle screen.
      if(!s.busy)await wait(1300);
    }
    if(!s.busy){syncIdleEventArt();}
  });
  videoSkip.addEventListener('click',()=>{if(videoPlayerEnd)videoPlayerEnd(true);else stopSceneVideo();});
  videoPush.addEventListener('click',consumeScenePush);
  initVideoDB();
  // P-WORLD confirms the event CATEGORIES, not the full joint frequency table.
  // These weights are simulator-only staging, never advertised as measured machine frequencies.
  // The draw outcome is decided first; the scene script must never reverse that result.
  const MISS_WEAK_REACH=['reach_2d','reach_2d','reach_song','reach_drive'];
  const MISS_STRONG_REACH=['reach_sword','reach_garosp','reach_garosp','reach_amamiya'];
  const SYMBOL_REACH=['reach_2d','reach_drive','reach_sword','reach_sword','reach_garosp','reach_garosp','reach_garosp','reach_amamiya'];
  const GUARANTEED_SCENES = new Set(['reach_full']); // 全回転: hit-only
  const pickWeighted = arr => arr[Math.floor(Math.random()*arr.length)];
  let previewTimer=null;
  let lastNormalScript=null;
  const labelScene = key => ({
    normal_background:'通常背景',preview_hold:'保留変化予告',preview_knight:'騎士と剣の間背景',
    reach_story:'牙狼連続予告',reach_flash:'牙狼フラッシュ予告',
    reach_2d:'2Dリーチ',reach_song:'楽曲SPリーチ',reach_drive:'駆動SPリーチ',
    reach_sword:'牙狼剣舞SPリーチ',reach_garosp:'牙狼SPリーチ',
    reach_amamiya:'牙狼SP「鵺」',reach_full:'全回転リーチ',
    charge:'GARO CHARGE',bigwin:'図柄揃い',first_battle:'1st BATTLE',
    extreme_mode:'極限7500 · 牙狼剣',extreme_shindai:'極限7500 · 心大願',
    battle_success:'極限7500 勝利',battle_fail:'極限7500 敗北',
    lt_ready_modern:'魔戒CHANCE · モダン',lt_ready_classic:'魔戒CHANCE · クラシック',
    lt_ready_vfog:'魔戒CHANCE · V.F.O.G.',
    lt_7500:'魔戒CHANCE 7500',lt_1500:'魔戒CHANCE 1500',lt_end:'魔戒CHANCE 終了'
  }[key] || key);
  function buildNormalScript(outcome) {
    // Outcome-independent spin can have a weak or losing SP reach; no 'guaranteed' scene on a miss.
    // GARO CHARGE is a separate 2R path and never plays the 10R symbol-reach sequence.
    if(outcome==='charge')return {outcome, className:'charge', scenes:[
      {key:'charge',phase:'2R SPECIAL NOTICE', ms:3000}
    ], finish:'charge'};
    if(outcome==='miss'){
      const r=Math.random();
      if(r<.74)return {outcome,className:'quiet',scenes:[],finish:'miss'};
      if(r<.94){
        return {outcome,className:'weak-miss',scenes:[
          {key:'preview_hold',phase:'先読み予告',ms:2500},
          {key:pickWeighted(MISS_WEAK_REACH),phase:'SP REACH',ms:8000}
        ],finish:'miss'};
      }
      return {outcome,className:'strong-miss',scenes:[
        {key:pickWeighted(['preview_knight','reach_story','reach_flash']),phase:'強予告',ms:3500},
        {key:pickWeighted(MISS_STRONG_REACH),phase:'SP REACH',ms:15000}
      ],finish:'miss'};
    }
    if(outcome==='symbol'){
      // 0.8% of symbol hits show the assured-hit 全回転. Never select it for miss/charge.
      if(Math.random()<.008)return {outcome,className:'guaranteed-hit',scenes:[
        {key:'preview_knight',phase:'先読み予告',ms:3000},
        {key:'reach_full',phase:'大当り濃厚 · 全回転',ms:18000}
      ],finish:'symbol'};
      const preview=pickWeighted(['preview_hold','preview_knight','reach_story','reach_flash']);
      const reach=pickWeighted(SYMBOL_REACH);
      const scenes=[{key:preview,phase:'先読み・予告',ms:3000}];
      if(reach==='reach_2d' || reach==='reach_drive'){
        // A lower reach may develop into a higher reach before the resolved hit.
        scenes.push({key:reach,phase:'リーチ発展',ms:6000});
        scenes.push({key:pickWeighted(['reach_garosp','reach_sword']),phase:'SP 発展',ms:12000});
      } else scenes.push({key:reach,phase:'SP REACH',ms:12000});
      return {outcome,className:'symbol-hit',scenes,finish:'symbol'};
    }
    throw new Error('Unknown draw outcome: '+outcome);
  }
  function assertNormalScript(script){
    if(script.outcome!=='symbol' && script.scenes.some(scene=>GUARANTEED_SCENES.has(scene.key)))
      throw new Error('Guaranteed symbol win animation entered a non-symbol result');
    if(script.outcome==='charge' && script.scenes.some(scene=>scene.key!=='charge'))
      throw new Error('GARO CHARGE animation contaminated by symbol reach');
  }
  function markPresentation(phase,detail){
    $el.banner.textContent=phase;
    $el.screenMessage.textContent=detail;
  }

  function showEventArt(key){
    const art=$el.extremeModeArt;
    if(!art)return;
    const url=posterFile(key);
    art.dataset.eventArt=key||'';
    if(key==='extreme_mode' || !url)art.style.removeProperty('--extreme-mode-image');
    else art.style.setProperty('--extreme-mode-image',`url("${url}")`);
    art.classList.remove('scene-enter');void art.offsetWidth;art.classList.add('scene-enter');
    art.style.opacity='1';art.style.visibility='visible';
    $el.display.dataset.scene=key||'';
  }
  function hideEventArt(force=false){
    const art=$el.extremeModeArt;if(!art)return;
    art.dataset.eventArt='';art.style.removeProperty('--extreme-mode-image');
    art.classList.remove('scene-enter');
    art.style.opacity=force?'0':'';art.style.visibility=force?'hidden':'';
    delete $el.display.dataset.scene;
  }
  function ltModeScene(){
    return {modern:'lt_ready_modern',classic:'lt_ready_classic',vfog:'lt_ready_vfog'}[s.ltPresentation]||'lt_ready_modern';
  }
  function battleModeScene(){return s.extremeNotify==='shindai'?'extreme_shindai':'extreme_mode';}
  function syncIdleEventArt(){
    if(s.completed){hideEventArt(true);return;}
    if(s.busy)return;
    if(s.mode==='battle'){showEventArt(battleModeScene());return;}
    if(s.mode==='lt'){showEventArt(ltModeScene());return;}
    hideEventArt(true);
  }
  const storage = () => {
    try {
      const source=transactionBase||s;
      const obj={...source,busy:false,auto:false,points:source.points.slice(-220),history:source.history.slice(0,70)};
      if(transactionBase){obj.pendingTurn=turnPlan;for(const k of ['sound','volume','vibration','videoEnabled','officialVideosEnabled','custom','speed','autoHold'])obj[k]=s[k];}
      localStorage.setItem(KEY,JSON.stringify(obj));return true;
    }catch(e){return false;}
  };
  function queueArchive(event){
    const row={session:s.hallSession,...event,id:event.id||(globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2))};
    s.archiveQueue.push(row);return row;
  }
  function flushArchive(){
    if(!archiveDb||archiveWriting||transactionBase||!s.archiveQueue.length)return;
    const rows=s.archiveQueue.slice();archiveWriting=true;
    try{
      const tx=archiveDb.transaction('events','readwrite');const store=tx.objectStore('events');
      for(const row of rows)store.put(row);
      tx.oncomplete=()=>{archiveWriting=false;const ids=new Set(rows.map(x=>x.id));s.archiveQueue=s.archiveQueue.filter(x=>!ids.has(x.id));mergeHallArchive(rows);if(transactionBase)transactionBase.archiveQueue=transactionBase.archiveQueue.filter(x=>!ids.has(x.id));storage();};
      tx.onerror=tx.onabort=()=>{archiveWriting=false;};
    }catch(e){archiveWriting=false;}
  }
  function initArchive(){
    try{
      for(let i=0;i<s.history.length;i++){const h=s.history[i];if(!h.id){h.id='legacy-'+h.time+'-'+h.spin+'-'+i;queueArchive(h);}}
      storage();
      if(!window.indexedDB)return;
      const req=indexedDB.open('garo12-long-history',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('events',{keyPath:'id'});
      req.onsuccess=()=>{archiveDb=req.result;loadHallArchive();flushArchive();};
    }catch(e){}
  }
  function exportArchive(){
    const download=rows=>{
      const fields=['id','time','type','title','balls','spin','hitSpin','test','mode','outcome','net'];
      const csv='\uFEFF'+[fields,...rows.map(h=>fields.map(k=>h[k]??''))].map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n');
      const u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download='garo12-history-v27.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),5000);
    };
    const merge=rows=>{const all=new Map([...rows,...s.archiveQueue,...s.history].map(x=>[x.id||JSON.stringify(x),x]));download([...all.values()].sort((a,b)=>a.time-b.time));};
    if(!archiveDb){toast('장기 저장소 연결 전 · 현재 보관된 기록만 내보냅니다.');merge([]);return;}
    try{const q=archiveDb.transaction('events','readonly').objectStore('events').getAll();q.onsuccess=()=>merge(q.result);q.onerror=()=>merge([]);}catch(e){merge([]);}
  }
  function toast(message){
    $el.toast.textContent=message;$el.toast.classList.add('show');clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>$el.toast.classList.remove('show'),2400);
  }
  // Each asset has an original demo fallback. Licensed official sounds are user-supplied;
  // no third-party audio is included in this project.
  const COMPLETE_VOICE_MIGRATION_KEY = 'garo12-complete-default-ja-v1_9';
  const migrateCompleteVoice = (() => {
    try {
      if(!window.GARO_INLINE_SFX?.complete) return false;
      const pending = localStorage.getItem(COMPLETE_VOICE_MIGRATION_KEY)!=='1';
      if(pending) localStorage.setItem(COMPLETE_VOICE_MIGRATION_KEY,'1');
      return pending;
    } catch(e) { return false; }
  })();
  const SOUND_KEYS=['prewin_gold','cfog_red','battle_victory','god7500','complete'];
  const SOUND_LABELS={prewin_gold:'선축하음(금색)',cfog_red:'C.F.O.G. 빨강',battle_victory:'7500 배틀 승리',god7500:'GOD OF GARO 7500',complete:'컴플리트 기능 작동 · 일본어 안내 음성'};
  const soundFiles={},soundPlayers={},soundOrigin={},soundObjectUrls={};
  let soundDb=null;
  const storeName='audio_files';
  function soundStatus(key,message){
    const target=$('status_'+key);if(target)target.textContent=message;
    const count=SOUND_KEYS.filter(k=>['official','uploaded'].includes(soundOrigin[k])).length;
    if($('soundCount'))$('soundCount').textContent=count+'/'+SOUND_KEYS.length;
  }
  function setSoundTrack(key,src,kind){
    const player=new Audio(); player.preload='auto'; player.volume=s.volume;
    soundPlayers[key]=player;soundOrigin[key]=kind;
    player.addEventListener('canplay',()=>{
      if(soundPlayers[key]!==player)return;
      soundStatus(key,kind==='voice'?'기본 음성 · コンプリート機能が作動しました。'
        :kind==='demo'?'기본 효과음 · 자체 제작':kind==='official'?'공식 파일 · 자동 연결':'내 음원 · 브라우저에 연결');
    },{once:true});
    player.addEventListener('error',()=>{
      if(soundPlayers[key]!==player)return;
      if(kind==='official')loadDefaultSound(key,'demo');
      else if(kind==='voice')setSoundTrack(key,'assets/sfx/demo_complete.mp3','demo');
      else soundStatus(key,'음원 로딩 실패 · 임시 소리 사용');
    },{once:true});
    player.src=src; player.load();
  }
  function loadDefaultSound(key,stage='official'){
    // v1.9: the user's Japanese COMPLETE announcement is the bundled default.
    // Inlining avoids a missing MP3 on GitHub Pages after a two-file update.
    // A manual sound upload in this browser can still override the default.
    if(key==='complete' && window.GARO_INLINE_SFX?.complete){
      setSoundTrack(key,window.GARO_INLINE_SFX.complete,'voice');
      return;
    }
    const src=stage==='official'?`assets/sfx/${key}.mp3`:(window.GARO_INLINE_SFX?.[key]||`assets/sfx/demo_${key}.mp3`);
    setSoundTrack(key,src,stage);
  }
  function playSoundEffect(key){
    if(recovering||!s.sound)return;
    const player=soundPlayers[key];
    // Allow the COMPLETE voice to start as soon as its data URI finishes loading.
    // The play() promise waits for media readiness; don't prematurely fall back to synth notes.
    if(player && (key==='complete'||player.readyState>=2)){
      try {player.pause();player.currentTime=0;player.volume=s.volume;
        const p=player.play();if(p&&p.catch)p.catch(()=>audio(key==='complete'?'complete':'win'));
      }catch(e){audio(key==='complete'?'complete':'win');}
    }else audio(key==='complete'?'complete':'win');
  }
  function openSoundDialog(){
    const dialog=$('soundDialog');
    if(dialog.showModal){if(!dialog.open)dialog.showModal();}
    else dialog.setAttribute('open','');
    $('soundVolume').value=Math.round(s.volume*100);
    $('volumeText').textContent=Math.round(s.volume*100)+'%';
  }
  function closeSoundDialog(){const d=$('soundDialog');if(d.close)d.close();else d.removeAttribute('open');}
  function connectSoundFile(key,file,persist=true){
    if(!SOUND_KEYS.includes(key)||!file)return;
    if(!file.type.startsWith('audio/') && !/\.(mp3|ogg|wav|m4a)$/i.test(file.name)){toast('오디오 파일을 선택해주세요.');return;}
    if(soundObjectUrls[key])URL.revokeObjectURL(soundObjectUrls[key]);
    const url=URL.createObjectURL(file);soundObjectUrls[key]=url;
    setSoundTrack(key,url,'uploaded');
    soundStatus(key,'내 음원 연결 중: '+file.name);
    if(persist)saveSoundToDB(key,file);
  }
  function soundStore(mode,key,value){
    if(!soundDb)return;
    try {const tx=soundDb.transaction(storeName,'readwrite');const store=tx.objectStore(storeName);
      if(mode==='put')store.put(value,key);else store.delete(key);
    }catch(e){}
  }
  function saveSoundToDB(key,file){soundStore('put',key,file);}
  function removeSoundFromDB(key){soundStore('delete',key);}
  function initializeSoundDB(){
    if(!('indexedDB'in window))return;
    try {const request=indexedDB.open('garo12-sound-pack-v1',1);
      request.onupgradeneeded=()=>request.result.createObjectStore(storeName);
      request.onsuccess=()=>{
        soundDb=request.result;
        if(migrateCompleteVoice){
          try { soundDb.transaction(storeName,'readwrite').objectStore(storeName).delete('complete'); }
          catch(e) { /* IndexedDB may be unavailable in private browsing. */ }
        }
        const tx=soundDb.transaction(storeName,'readonly');
        SOUND_KEYS.forEach(key=>{
          if(key==='complete' && migrateCompleteVoice)return;
          const get=tx.objectStore(storeName).get(key);
          get.onsuccess=()=>{if(get.result instanceof Blob)connectSoundFile(key,get.result,false);};
        });
      };
    }catch(e){}
  }
  SOUND_KEYS.forEach(key=>loadDefaultSound(key));
  initializeSoundDB();
  ['soundSetup','soundSettings'].forEach(id=>$(id).addEventListener('click',openSoundDialog));
  ['soundClose','soundDone'].forEach(id=>$(id).addEventListener('click',closeSoundDialog));
  $('soundDialog').addEventListener('click',e=>{if(e.target.id==='soundDialog')closeSoundDialog();});
  $('soundVolume').addEventListener('input',e=>{
    s.volume=Number(e.target.value)/100;
    $('volumeText').textContent=e.target.value+'%';
    Object.values(soundPlayers).forEach(player=>player.volume=s.volume);
    videoElement.volume=s.volume;try{youtubePlayer?.setVolume(Math.round(s.volume*100));}catch(e){}
    storage();
  });
  document.querySelectorAll('[data-sfx-preview]').forEach(btn=>btn.addEventListener('click',()=>{
    s.sound=true;render();playSoundEffect(btn.dataset.sfxPreview);
  }));
  document.querySelectorAll('[data-sfx-file]').forEach(input=>input.addEventListener('change',e=>{
    if(e.target.files?.[0]){connectSoundFile(e.target.dataset.sfxFile,e.target.files[0]);toast('효과음 연결 완료');}
    e.target.value='';
  }));
  document.querySelectorAll('[data-sfx-reset]').forEach(btn=>btn.addEventListener('click',()=>{
    const key=btn.dataset.sfxReset;
    if(soundObjectUrls[key]){URL.revokeObjectURL(soundObjectUrls[key]);delete soundObjectUrls[key];}
    removeSoundFromDB(key);loadDefaultSound(key);toast('기본 음향으로 복원');
  }));
  function audio(type='tap'){
    if(recovering||!s.sound)return;
    try{
      const Ctx=window.AudioContext||window.webkitAudioContext;
      if(!Ctx)return;
      audioCtx ||= new Ctx();
      if(audioCtx.state==='suspended') audioCtx.resume();
      const now=audioCtx.currentTime;
      const notes = type==='saki'?[[440,0,.13],[660,.15,.18]]:type==='atsu'?[[330,0,.1],[440,.1,.1],[880,.2,.3]]:type==='celebrate'?[[523,0,.1],[784,.12,.12],[1047,.25,.32]]:type==='complete'?[[392,0,.24],[523,.19,.26],[659,.38,.26],[784,.56,.32],[1047,.89,.55],[1319,1.19,.52]]:type==='win'?[[523,.0,.11],[659,.10,.11],[784,.22,.13],[1047,.39,.30]]:type==='loss'?[[320,0,.10],[220,.13,.19]]:type==='battle'?[[220,0,.12],[330,.13,.14],[440,.29,.20]]:[[610,0,.04],[760,.065,.035]];
      notes.forEach(([freq,offset,dur],idx)=>{
        const osc=audioCtx.createOscillator();const gain=audioCtx.createGain();
        osc.type=type==='loss'?'sawtooth':type==='win'?'triangle':'sine';osc.frequency.setValueAtTime(freq,now+offset);
        gain.gain.setValueAtTime(0,now+offset);gain.gain.linearRampToValueAtTime(type==='win'?.14:.055,now+offset+.014);
        gain.gain.exponentialRampToValueAtTime(.001,now+offset+dur);
        osc.connect(gain);gain.connect(audioCtx.destination);osc.start(now+offset);osc.stop(now+offset+dur+.02);
      });
    }catch(e){}
  }
  const HAPTICS=Object.freeze({
    notice:[150],strong:[100,70,100,70,250],charge:[180,80,300],
    win:[200,80,300,80,500],first:[250,100,400],
    extreme:[300,100,500,100,800],lt:[500,100,300,100,500],
    complete:[500,120,500,120,500,120,1000]
  });
  function vibrate(pattern){try{return !recovering&&s.vibration&&typeof navigator.vibrate==='function'&&navigator.vibrate(pattern);}catch(e){return false;}}
  function installVibrationControls(){
    const dialog=$('soundDialog');if(!dialog||$('vibrationEnabled'))return;
    const panel=document.createElement('div');panel.style.cssText='padding:12px;margin:12px 0;border:1px solid #bca46b66;border-radius:10px;display:flex;flex-wrap:wrap;align-items:center;gap:10px;';
    const label=document.createElement('label');label.style.cssText='display:flex;align-items:center;gap:8px;cursor:pointer;';
    const check=document.createElement('input');check.type='checkbox';check.id='vibrationEnabled';check.checked=s.vibration;
    label.append(check,document.createTextNode('휴대폰 진동 ON/OFF'));panel.append(label);
    check.addEventListener('change',()=>{s.vibration=check.checked;if(!s.vibration)try{navigator.vibrate?.(0);}catch(e){}storage();});
    for(const [name,pattern] of [['777 진동 테스트',HAPTICS.win],['7500 진동 테스트',HAPTICS.extreme]]){
      const btn=document.createElement('button');btn.type='button';btn.textContent=name;btn.style.cssText='padding:8px;border:1px solid #bca46b;border-radius:6px;background:#242018;color:#f6dfab;cursor:pointer;';
      btn.addEventListener('click',()=>{const msg=!s.vibration?'진동 설정을 ON으로 변경하세요.':typeof navigator.vibrate!=='function'?'이 브라우저는 웹 진동 미지원':vibrate(pattern)?'진동 요청 완료 · 실제 진동을 확인하세요.':'진동 요청 차단 · 기기 설정 확인';status.textContent=msg;});panel.append(btn);
    }
    const status=document.createElement('small');status.style.cssText='flex-basis:100%;';status.textContent='안드로이드 지원 브라우저 · iOS 웹 진동 미지원';panel.append(status);
    const volume=$('soundVolume');const row=volume?.closest('label')||volume?.parentElement;
    if(row&&row!==dialog)row.insertAdjacentElement('afterend',panel);else dialog.append(panel);
  }
  function burst(count=50){
    if(s.speed==='fast')return;
    const fragment=document.createDocumentFragment();
    for(let i=0;i<count;i++){
      const star=document.createElement('i');star.className='spark';
      star.style.setProperty('--a',`${Math.round(Math.random()*360)}deg`);
      star.style.setProperty('--d',`${randInt(80,250)}px`);
      star.style.background=['#fff6ce','#ffdc6f','#d7863b','#7bffdb'][randInt(0,3)];
      star.style.animationDelay=`${(Math.random()*.15).toFixed(2)}s`;
      fragment.appendChild(star);
    }
    $el.sparkLayer.appendChild(fragment);
    setTimeout(()=>$el.sparkLayer.replaceChildren(),1300);
  }
  function flash(){
    $el.impactFlash.classList.remove('flash');void $el.impactFlash.offsetHeight;$el.impactFlash.classList.add('flash');
  }
  function setReels(a,b,c){
    [...$el.reels.children].forEach((node,i)=>node.textContent=[a,b,c][i]);
  }
  function randomReels(){
    let a=randInt(1,9),b=randInt(1,9),c=randInt(1,9);
    if(a===b&&b===c)c=(c%9)+1;
    setReels(a,b,c);
  }
  function phaseView(){
    const names={normal:'NORMAL MODE',battle:'極限 7500 BATTLE',lt:'魔戒 CHANCE LT'};
    $el.display.dataset.phase=s.mode;
    $el.display.dataset.extremeStage = s.mode==='battle'?(s.busy?'action':'ready'):'off';
    $el.screenPhase.textContent=names[s.mode];
    $el.modeMini.textContent=s.mode==='normal'?'NORMAL':s.mode==='battle'?'BATTLE':'MAKAI LT';
    ['Normal','Battle','LT'].forEach((key)=>{
      const phase=$(`phase${key}`),id=key.toLowerCase();phase.className='phase';
      if((key==='Normal'&&s.mode==='normal')||(key==='Battle'&&s.mode==='battle')||(key==='LT'&&s.mode==='lt'))phase.classList.add('phase-active'); if(key==='Battle') phase.classList.add('phase-battle'); if(key==='LT') phase.classList.add('phase-lt');
    });
    $el.spinLabel.textContent=s.busy?'연출 진행 중':s.mode==='normal'?'회전 시작':s.mode==='battle'?'7500 결전': '마계 LT 결전';
    $el.spinSublabel.textContent=s.busy?'RESULT IN PROGRESS':s.mode==='normal'?'SPACE · TAP TO SPIN':'SPACE · RESOLVE BATTLE';
    $el.spinButton.disabled=s.busy||s.completed;
    if(s.completed){
      $el.display.dataset.phase='complete';
      $el.modeMini.textContent='COMPLETE';
      $el.spinLabel.textContent='컴플리트 · 플레이 종료';
      $el.spinSublabel.textContent='RESET TO START NEW DAY';
    }
    if(!s.busy){
      $el.screenFocus.style.opacity=s.mode==='normal'?'1':'0';
      $el.battleOverlay.hidden=s.mode==='normal';
      if(s.mode==='battle'){
        $el.battleOverlay.dataset.kind='battle';$el.battleEyebrow.textContent='EXTREME CHALLENGE';$el.battleTitle.innerHTML='極限<br>7500';
        $el.battleSub.textContent=s.extremeNotify==='shindai'?'心大願告知 · 고요 속에서 승부':'牙狼剣告知 · 검을 눌러 승부';$el.banner.textContent='運命の一撃';
        $el.screenMessage.textContent='다음 결전에서 50% 판정';
      }else if(s.mode==='lt'){
        $el.battleOverlay.dataset.kind='lt';$el.battleEyebrow.textContent='LUCKY TRIGGER · LOOP';$el.battleTitle.innerHTML='魔戒<br>CHANCE';
        $el.battleSub.textContent='演出 '+({modern:'MODERN',classic:'CLASSIC',vfog:'V.F.O.G.'}[s.ltPresentation]||'MODERN')+' · LT 지속 약 76%';$el.banner.textContent='MAKAI CHANCE LT';
        $el.screenMessage.textContent='다음 결전에서 출구슬 결정';
      }
    }
    $el.onScreenSpin.textContent=String(s.currentDry).padStart(4,'0')+' G';
    syncIdleEventArt();
  }
  function currentNet(){return s.payout-s.spent;}
  function updateMinNet(){s.minNet=Math.min(s.minNet,currentNet());}
  function completeMY(){return Math.max(0,Math.round(currentNet()-s.minNet));}
  function hasReachedComplete(){return completeMY()>=COMPLETE_TARGET;}
  function markComplete(){
    if(s.completed)return;
    s.completed=true;s.completeAt=Date.now();s.auto=false;
    clearTimeout(autoTimer);autoTimer=null;
    s.history.unshift(queueArchive({type:'complete',title:'コンプリート 달성 · MY 95,000발',balls:0,test:false,
      spin:s.totalSpins,hitSpin:null,time:Date.now()}));
    s.history=s.history.slice(0,70);
    addPoint(true);
    playSoundEffect('complete');
    burst(150);flash();vibrate(HAPTICS.complete);
    toast('COMPLETE! MY 95,000발 달성 · 플레이 종료');
  }
  function addPoint(force=false){
    const p={x:s.totalSpins,y:Math.round(s.payout-s.spent),time:Date.now()};
    if(force||s.totalSpins%4===0||s.points.length===1)s.points.push(p);
    if(s.points.length>240)s.points=[s.points[0],...s.points.filter((_,i)=>i%2===0).slice(-190)];
  }
  function record(type,title,balls,test=false,hitSpin=0){
    s.lastPayout=balls;
    test=test||Number(s.multiplier)!==1;
    statGroup(test,batchActive).paid+=balls;
    if(test)s.testEvents++;
    const event=queueArchive({type,title,balls,test,spin:s.totalSpins,hitSpin:Math.max(0,Math.round(hitSpin)),time:Date.now(),mode:s.mode,net:Math.round(s.payout-s.spent)});
    s.history.unshift(event);s.hallHits.push(event);if(s.hallHits.length>1200)s.hallHits=s.hallHits.slice(-1200);
    s.history=s.history.slice(0,70);
    addPoint(true);
  }
  function addPayout(amount,count=1){
    s.payout+=amount;s.totalHits+=count;
    s.currentChain+=count;s.chainBalls+=amount;
    s.maxChainBalls=Math.max(s.maxChainBalls,s.chainBalls);
    s.bestChain=Math.max(s.bestChain,s.currentChain);
  }
  function finishChain(){
    if(s.chainBalls>0&&!batchActive&&s.mode!=='normal')s.lastRush={balls:s.chainBalls,chain:s.currentChain,time:Date.now(),test:s.labChain};
    s.currentChain=0;s.chainBalls=0;s.labChain=false;s.mode='normal';
  }
  function setInfo(msg,tag){$el.screenMessage.textContent=msg;$el.banner.textContent=tag||msg;}
  function render(){
    const net=Math.round(s.payout-s.spent);
    const my=completeMY();
    const pct=Math.min(100,Math.max(0,my/COMPLETE_TARGET*100));
    $el.completeProgress.textContent=`${fmt(my)} / ${fmt(COMPLETE_TARGET)}발`;
    $el.completeFill.style.width=pct.toFixed(2)+'%';
    $el.completeLeft.textContent=s.completed?'컴플리트 달성 · 당일 플레이 종료':`남은 차구슬 ${fmt(Math.max(0,COMPLETE_TARGET-my))}발`;
    $el.completeStatus.textContent=s.completed?'COMPLETE':pct>=95?'임박':pct>=80?'주의':'MY PROGRESS';
    $el.completeStatus.classList.toggle('complete-warning',pct>=80&&!s.completed);
    $el.completeStatus.classList.toggle('complete-done',s.completed);
    $el.netBalls.innerHTML=`${net>0?'+':''}${fmt(net)} <small>발</small>`;
    $el.netBalls.classList.toggle('negative',net<0);
    $el.profitDirection.textContent=net>0?'▲ PLUS':net<0?'▼ MINUS':'— ZERO';
    $el.profitDirection.style.color=net>=0?'#5be6b4':'#ff8888';
    $el.paidBalls.textContent=fmt(s.payout);$el.spentBalls.textContent=fmt(s.spent);
    $el.totalSpins.textContent=fmt(s.totalSpins);$el.currentDry.textContent=fmt(s.currentDry);
    $el.totalHits.textContent=fmt(s.totalHits);$el.chargeHits.textContent=fmt(s.chargeHits);
    $el.battleEntries.textContent=fmt(s.battleEntries);$el.ltEntries.textContent=fmt(s.ltEntries);
    $el.currentChain.textContent=fmt(s.currentChain);$el.bestChain.textContent=fmt(s.bestChain);
    $el.machinePayout.textContent=String(Math.round(s.payout)).padStart(6,'0').slice(-8);
    $el.lastReward.innerHTML=`LAST PAYOUT <b>${s.lastPayout?fmt(s.lastPayout)+' BALLS':'—'}</b>`;
    $el.onScreenSpin.textContent=String(s.currentDry).padStart(4,'0')+' G';
    $el.historyCount.textContent=`${s.history.length} EVENTS`;
    if(s.history.length){$el.historyList.innerHTML=s.history.slice(0,30).map(h=>
      `<div class="history-row"><span class="history-icon ${h.type==='charge'?'charge':h.type==='lt'?'lt':h.type==='complete'?'complete':''}">${h.type==='charge'?'✧':h.type==='lt'?'♛':h.type==='complete'?'★':'✦'}</span><span class="history-details"><b>${escapeHtml(h.title)}${h.test?'<span class="test-tag">TEST</span>':''}</b><small>${h.type==='complete'?'컴플리트 · ':Number.isFinite(h.hitSpin)?(h.hitSpin===0?'연속 0G · ':'당첨 '+fmt(h.hitSpin)+'G · '):'이전 기록 · '}누적 ${fmt(h.spin)}G · ${new Date(h.time).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'})}</small></span><span class="history-payout">${h.type==='complete'?'COMPLETE':'+'+fmt(h.balls)+'<small>발</small>'}</span></div>`).join('');}
    else $el.historyList.innerHTML='<div class="history-empty">아직 기록이 없습니다.<br>첫 회전을 시작해보세요.</div>';
    $el.autoToggle.classList.toggle('running',s.auto);
    $el.autoToggle.disabled=s.completed;
    ['forceWin','rushDirect','batchTest','swordButton'].forEach(id=>$(id).disabled=s.completed);
    $el.completeOverlay.hidden=!s.completed;
    $el.completeOverlayMY.textContent=fmt(my);
    $el.autoText.textContent=s.auto?'자동 회전 중 · 정지':'자동 회전 시작';
    $el.autoIcon.textContent=s.auto?'■':'▶';$el.autoStatus.textContent=s.auto?'ON':'OFF';
    $el.spinRate.value=s.rate;$el.probSelect.value=s.multiplier;
    if($('extremeNotify'))$('extremeNotify').value=s.extremeNotify;
    if($('ltPresentation'))$('ltPresentation').value=s.ltPresentation;
    $el.soundLabel.textContent=s.sound?'ON':'OFF';
    document.querySelectorAll('[data-speed]').forEach(el=>el.classList.toggle('active',el.dataset.speed===String(s.speed)));
    phaseView();
    $el.statusText.textContent=s.completed?'COMPLETE · 95,000발 달성 · 플레이 종료':autoStoppedByHit
      ? `${autoStopReason} · ${s.busy?'당첨 연출 진행 중':'자동 OFF · 수동 회전으로 계속'}`
      : `${s.busy?'연출 진행 중':s.auto?'자동 회전 중':'대기 중'} · ${s.multiplier===1?'실제 스펙':'테스트 확률'} ×${s.multiplier}`;
    renderHolds();drawChart();storage();
  }
  function escapeHtml(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

  function drawChart(){
    cancelAnimationFrame(chartRAF);if(hallTab!=='slump')return;
    chartRAF=requestAnimationFrame(()=>{
      const canvas=$el.chart,area=canvas.getBoundingClientRect();if(area.width<1||area.height<1)return;
      const dpr=Math.min(window.devicePixelRatio||1,2),w=area.width,h=area.height;canvas.width=Math.floor(w*dpr);canvas.height=Math.floor(h*dpr);
      const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);ctx.fillStyle='#050505';ctx.fillRect(0,0,w,h);
      let series=hallDate==='session'?[...s.points.map(p=>({x:p.x,y:p.y,spin:p.x,time:p.time})),{x:s.totalSpins,spin:s.totalSpins,y:Math.round(s.payout-s.spent),time:Date.now()}]:archivedHallRows().filter(p=>Number.isFinite(p.net)&&['turn','batch_turn','normal','charge','lt','battle'].includes(p.type)).map(p=>({x:p.time,y:p.net,spin:p.spin,time:p.time,session:p.session}));
      series=series.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y));
      if(!series.length){hallChartCoords=[];ctx.fillStyle='#999';ctx.font='12px sans-serif';ctx.textAlign='center';ctx.fillText('저장된 수지 기록 없음',w/2,h/2);const info=$('v29ChartInfo');if(info)info.textContent='이 날짜의 수지 기록이 없습니다.';return;}
      const xmax=Math.max(...series.map(p=>p.x)),xmin=hallDate==='session'?(hallZoom?Math.max(0,xmax-500):0):(hallZoom?Math.max(series[0].x,xmax-7200000):series[0].x);
      if(hallZoom)series=series.filter(p=>p.x>=xmin);
      const ys=series.map(p=>p.y),low=Math.min(0,...ys),high=Math.max(0,...ys),raw=Math.max(1000,(high-low)/4);
      const pow=10**Math.floor(Math.log10(raw)),step=[1,2,5,10].map(n=>n*pow).find(v=>v>=raw)||raw;
      let min=Math.floor(low/step)*step,max=Math.ceil(high/step)*step;if(min===max){min-=step;max+=step;}
      $el.chartMin.textContent='최저 눈금 '+fmt(min);$el.chartMax.textContent='최고 눈금 '+fmt(max);
      const px=54,py=13,pw=Math.max(10,w-px-9),ph=Math.max(10,h-py-26),range=Math.max(1,xmax-xmin);
      const coord=p=>({cx:px+pw*(p.x-xmin)/range,cy:py+ph*(1-(p.y-min)/(max-min))});
      ctx.font='10px sans-serif';ctx.lineWidth=.8;ctx.textAlign='right';
      for(let n=min;n<=max+step*.1;n+=step){const y=py+ph*(1-(n-min)/(max-min));ctx.strokeStyle=n===0?'#b83b39':'#464646';ctx.setLineDash(n===0?[]:[3,3]);ctx.beginPath();ctx.moveTo(px,y);ctx.lineTo(px+pw,y);ctx.stroke();ctx.fillStyle=n===0?'#ddd':'#00dba0';ctx.fillText(fmt(n),px-4,y+3);}
      ctx.setLineDash([]);ctx.strokeStyle='#777';ctx.strokeRect(px,py,pw,ph);
      ctx.fillStyle='#aaa';for(let i=0;i<=4;i++){const x=xmin+range*i/4;ctx.textAlign=i===0?'left':i===4?'right':'center';ctx.fillText(hallDate==='session'?fmt(Math.round(x))+'G':new Date(x).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',hour12:false}),px+pw*i/4,py+ph+16);}
      const parts=[];let part=[];for(const p of series){const last=part.at(-1);if(last&&hallDate!=='session'&&((last.session&&p.session&&last.session!==p.session)||p.spin<last.spin)){parts.push(part);part=[];}part.push(p);}if(part.length)parts.push(part);
      const grad=ctx.createLinearGradient(0,py,0,py+ph);grad.addColorStop(0,'#b0b0b0a8');grad.addColorStop(1,'#3b3b3b38');
      ctx.save();ctx.beginPath();ctx.rect(px,py,pw,ph);ctx.clip();
      for(const p of parts){const pts=p.map(coord);ctx.beginPath();pts.forEach((v,i)=>i?ctx.lineTo(v.cx,v.cy):ctx.moveTo(v.cx,v.cy));ctx.lineTo(pts.at(-1).cx,py+ph);ctx.lineTo(pts[0].cx,py+ph);ctx.closePath();ctx.fillStyle=grad;ctx.fill();ctx.beginPath();pts.forEach((v,i)=>i?ctx.lineTo(v.cx,v.cy):ctx.moveTo(v.cx,v.cy));ctx.strokeStyle='#eee';ctx.lineWidth=1.3;ctx.stroke();}
      const last=coord(series.at(-1));ctx.fillStyle='#e7e7e7';ctx.beginPath();ctx.arc(last.cx,last.cy,3,0,Math.PI*2);ctx.fill();ctx.restore();
      hallChartCoords=series.map(p=>({...p,...coord(p)}));const info=$('v29ChartInfo');if(info)info.textContent=(hallDate==='session'?'현재 누적 회전수 기준':'선택일의 저장 시점 차구슬 · 세션 기준')+' · 그래프 터치로 수치 확인';
    });
  }
  function clearShow(){
    $el.reels.classList.remove('spinning');$el.display.classList.remove('is-win','is-ready');
    $el.screenFocus.style.opacity='1';$el.battleOverlay.hidden=true;
    hideEventArt(true);
  }
  async function showSpinning(script){
    assertNormalScript(script);
    lastNormalScript=script;
    clearShow();$el.reels.classList.add('spinning');
    $el.focusKicker.textContent='FATE IS IN MOTION';$el.focusSub.textContent='運命を切り拓け';
    setInfo('숫자 변동 중...', 'SPINNING');
    audio('tap');
    clearInterval(interval);
    interval=setInterval(()=>randomReels(),s.speed==='fast'?16:Math.max(35,85/Number(s.speed)));
    try{
      if(!script.scenes.length){
        // Normal variation: most losing spins have no large hit-like theatrical scene.
        await normalBackground();
      }else{
        $el.screenFocus.style.opacity='0';
        for(const step of script.scenes){
          showEventArt(step.key);
          if(step.customCue)playCustomCue(step.phase);
          else if(['reach_garosp','reach_sword','reach_amamiya','reach_full'].includes(step.key))vibrate(HAPTICS.strong);
          markPresentation(step.phase,labelScene(step.key)+' · '+(script.outcome==='charge'?'GARO CHARGE': '연출 진행 중'));
          const played=step.customCue||step.key==='charge'?false:await playSceneVideo(step.key,{outcome:script.revival||step.phase==='リーチ発展'?'intro':script.outcome});
          if(!played)await motionFallback(step.key,step.ms);
        }
      }
      if(script.outcome==='miss' && script.scenes.length){
        // Retain losing reach picture while revealing failure; never reveal 777.
        markPresentation('ハズレ · 리치 실패',labelScene(script.scenes.at(-1).key)+' · 미당첨');
        await wait(tempo(1800));
      }
    }finally{
      clearInterval(interval);interval=null;$el.reels.classList.remove('spinning');
    }
    if(script.outcome==='miss'){hideEventArt(true);$el.screenFocus.style.opacity='1';}
    if(script.outcome!=='charge')await stopReelsSequential(script.outcome==='symbol'&&!script.revival,script.scenes.length>0);
    if(script.outcome==='charge'){
      // Charge uses a 2R animation, not the triple-seven symbol match.
      setReels(3,5,7);
    }
  }
  async function showBigWinner(amount,title='大当り',lab=false,artKey=null){
    $el.display.classList.add('is-win','is-ready');$el.battleOverlay.hidden=true;$el.screenFocus.style.opacity='1';
    // 2R GARO CHARGE must not show 7揃い. LT 1500/7500 use bonus scenes rather than normal 777.
    if(amount===300 || title==='GARO CHARGE')setReels(3,5,7);
    else if(s.mode==='lt' || s.mode==='battle' || artKey?.startsWith('lt_'))setReels(7,5,0);
    else setReels(7,7,7);
    $el.focusKicker.textContent=title;$el.focusSub.textContent=`+ ${fmt(amount)} BALLS`;
    $el.banner.textContent=amount===7500?'7500 EXTREME BONUS':amount===300?'GARO CHARGE':'BIG BONUS';
    $el.screenMessage.textContent=lab?'TEST 당첨 · 기록 반영':`축하합니다 · ${fmt(amount)}발 당첨`;
    showEventArt(artKey || (amount===300?'charge':amount===7500?'extreme_mode':'bigwin'));
    burst(amount===7500?85:55);flash();if(amount===7500)playSoundEffect('god7500');else audio('win');vibrate(amount===7500?HAPTICS.extreme:amount===300?HAPTICS.charge:HAPTICS.win);
    render();
    const played=await playSceneVideo(artKey || (amount===300?'charge':amount===7500?'extreme_mode':'bigwin'),{outcome:artKey==='lt_end'?'loss':'win'});
    if(!played)await wait(tempo(amount===7500?3000:amount===300?1400:2600));
    await showRoundDisplay(amount);
    $el.display.classList.remove('is-win','is-ready');
  }
  async function showConfrontation(isFirst=true,result=null){
    $el.screenFocus.style.opacity='0';$el.battleOverlay.hidden=false;
    $el.battleOverlay.dataset.kind=isFirst?'first':'battle';$el.battleEyebrow.textContent=isFirst?'1ST ROUND · JUDGEMENT':'EXTREME BATTLE';
    $el.battleTitle.innerHTML=isFirst?'初戦<br>BATTLE':'極限<br>7500';
    $el.battleSub.textContent='勝利の扉が開くか';$el.banner.textContent='運命を賭けた戦い';
    showEventArt(isFirst?'first_battle':battleModeScene());
    if(isFirst){playSoundEffect('cfog_red');}else audio('battle');
    const key=isFirst?'first_battle':battleModeScene();
    if(!await playSceneVideo(key,{push:true,outcome:'intro'})&&!(result==='win'&&await playSceneVideo(key,{push:true,outcome:'win'})))await wait(tempo(isFirst?10000:15000));
  }
  async function showBattleResult(success,message,effect=null,artKey=null){
    const ltEnd=artKey==='lt_end';
    const firstStage=artKey==='first_battle';
    $el.battleEyebrow.textContent=ltEnd?'MAKAI CHANCE · END':firstStage?'1ST BATTLE · JUDGEMENT':
      success?'VICTORY · BREAKTHROUGH':'DEFEAT · RETURN TO NORMAL';
    $el.battleTitle.innerHTML=ltEnd?'終<br>了':success?'勝<br>利':'敗<br>北';
    $el.battleSub.textContent=message;
    $el.banner.textContent=ltEnd?'LT 1,500 BONUS · 終了':success?'GOLDEN VICTORY':'CHALLENGE FAILED';
    if(artKey)showEventArt(artKey);
    if(success){flash();burst(70);if(effect)playSoundEffect(effect);else audio('win');if(firstStage)vibrate(HAPTICS.first);else if(artKey==='battle_success'||artKey==='lt_7500')vibrate(HAPTICS.extreme);else vibrate(HAPTICS.win);}else audio('loss');
    if(!artKey || !await playSceneVideo(artKey,{outcome:success?'win':'loss'}))await wait(tempo(success?4000:3000));
  }
  const normalRoll = (force=false) => {
    if(force)return 'symbol';
    const p=Math.random();let symbol=1/437.49*s.multiplier,charge=1/1749.97*s.multiplier;
    if(p<symbol)return 'symbol';if(p<symbol+charge)return 'charge';return 'miss';
  };
  function stopAutoAtHit(roll){
    if(!s.auto||!['symbol','charge'].includes(roll))return;
    s.auto=false;
    clearTimeout(autoTimer);autoTimer=null;
    autoStoppedByHit=true;
    autoStopReason=roll==='charge'?'GARO CHARGE 당첨':'도안 대당 당첨';
    // Busy remains true. Do NOT interrupt the winning sound, confrontation, or LT entry sequence.
    render();
  }
  async function normalTurn(force){
    s.totalSpins++;s.currentDry++;s.spent+=250/s.rate;updateMinNet();
    const hold=turnPlan.hold;if(turnPlan.consumeHold)s.holds.shift();
    const roll=hold.roll,test=force||hold.multiplier!==1;
    const stats=statGroup(test);countSpin(stats,roll);
    const script=turnPlan.script;
    for(const key of new Set(script.scenes.map(x=>x.key).filter(k=>REACH_KEYS.has(k))))statCue(stats.reach,key,roll==='symbol');
    for(const key of hold.cues)statCue(stats.cue,key,roll==='symbol');
    renderHolds();
    phaseView();
    await showSpinning(script);
    if(script.revival)await showRevival();
    // Stop before all winner SFX and animation; the animation is still awaited normally.
    stopAutoAtHit(roll);
    if(roll==='miss'){
      $el.focusKicker.textContent='THE GOLDEN KNIGHT';$el.focusSub.textContent='まだ、終わらない。';
      setInfo(`${fmt(s.currentDry)}회전 · 미당첨`, 'NEXT SPIN');
      syncIdleEventArt();
      addPoint();return;
    }
    const hitSpin=s.currentDry;
    addPoint(true);s.currentDry=0;
    if(roll==='charge'){
      s.chargeHits++;s.currentChain=0;s.payout+=300;s.totalHits++;
      record('charge','GARO CHARGE · 2R',300,test,hitSpin);
      await showBigWinner(300,'GARO CHARGE',test,'charge');
      $el.focusKicker.textContent='GARO CHARGE';$el.focusSub.textContent='2R · 300 BALLS';
      finishChain();setInfo('GARO CHARGE 당첨 · 통상 복귀','CHARGE COMPLETE');
      return;
    }
    s.labChain=test;
    addPayout(1500,1);record('normal','액정 도안 당첨 · 10R',1500,test,hitSpin);
    playSoundEffect('prewin_gold');
    await showBigWinner(1500,'図柄揃い',test,'bigwin');
    const firstWin=turnPlan.firstWin;stats.firstTry++;if(firstWin)stats.firstWin++;
    await showConfrontation(true,firstWin?'win':'loss');
    await showBattleResult(firstWin,firstWin?'극한 7500 배틀 진입':'1,500발 획득 후 통상 복귀',null,'first_battle');
    if(firstWin){
      s.mode='battle';s.battleEntries++;setInfo('7500 배틀 준비 · 다시 회전하세요','極限 7500 BATTLE');
      toast('1차 배틀 승리! 극한 7500 배틀 진입');
    }else{
      finishChain();setInfo('1차 배틀 패배 · 통상 복귀','NORMAL RETURN');
    }
  }
  async function battleTurn(force){
    clearShow();s.busy=true;
    const success=turnPlan.success,test=force||s.labChain||Number(s.multiplier)!==1;const stats=statGroup(test);stats.extTry++;if(success)stats.extWin++;
    await showConfrontation(false,success?'win':'loss');
    if(success){
      addPayout(7500,5);s.ltEntries++;record('lt','극한 7500 승리 · LT 진입',7500,test);
      await showBattleResult(true,'7,500발 + 魔戒 CHANCE LT','battle_victory','battle_success');
      await showBigWinner(7500,'極限 7500',test,'battle_success');
      // Change mode only AFTER the 7500 victory animation completes.
      s.mode='lt';vibrate(HAPTICS.lt);
      setInfo('마계 CHANCE LT 돌입 · 결전을 진행하세요','MAKAI CHANCE LT');
      toast('극한 7500 돌파! 마계 CHANCE LT 진입');
    }else{
      addPayout(1500,1);record('battle','극한 7500 배틀 종료',1500,test);
      await showBattleResult(false,'1,500발 획득 후 통상 복귀',null,'battle_fail');
      finishChain();setInfo('배틀 종료 · 통상 복귀','RETURN TO NORMAL');
    }
  }
  async function ltTurn(force){
    clearShow();$el.screenFocus.style.opacity='0';$el.battleOverlay.hidden=false;
    $el.battleOverlay.dataset.kind='lt';$el.battleEyebrow.textContent='MAKAI CHANCE · LUCKY TRIGGER';$el.battleTitle.innerHTML='魔戒<br>CHANCE';
    $el.battleSub.textContent='継続率 約76% · 7500 約25%';$el.banner.textContent='LT JUDGEMENT';
    const roll=turnPlan.ltRoll,test=force||s.labChain||Number(s.multiplier)!==1;const stats=statGroup(test);stats.ltTry++;if(roll<.76)stats.ltKeep++;if(roll<.25)stats.lt7500++;
    showEventArt(ltModeScene());
    audio('battle');const ltKind=roll<.25?'lt7500':roll<.76?'lt1500':'ltend';
    if(!await playSceneVideo(ltModeScene(),{outcome:ltKind})&&!await playSceneVideo(ltModeScene(),{outcome:'intro'}))await wait(tempo(12000));
    if(roll<.25){
      addPayout(7500,5);record('lt','마계 CHANCE · 7,500발 연속',7500,test);
      await showBattleResult(true,'7,500발 · LT 계속',null,'lt_7500');
      await showBigWinner(7500,'MAKAI 7500',test,'lt_7500');
      setInfo('7,500발! 마계 LT 지속','MAKAI LOOP CONTINUES');
    }else if(roll<.76){
      addPayout(1500,1);record('lt','마계 CHANCE · 1,500발 지속',1500,test);
      await showBattleResult(true,'1,500발 · LT 계속',null,'lt_1500');
      await showBigWinner(1500,'MAKAI BONUS',test,'lt_1500');
      setInfo('1,500발 · 마계 LT 지속','MAKAI LOOP CONTINUES');
    }else{
      addPayout(1500,1);record('lt','마계 CHANCE · 1,500발 종료',1500,test);
      await showBattleResult(false,'1,500발 · LT 종료',null,'lt_end');
      await showBigWinner(1500,'MAKAI END 1500',test,'lt_end');
      finishChain();setInfo('마계 CHANCE 1,500발 종료 · 통상 복귀','MAKAI CHANCE END');
    }
  }
  function scheduleAuto(){
    clearTimeout(autoTimer);
    if(!s.auto||s.busy)return;
    autoTimer=setTimeout(()=>{if(s.auto&&!s.busy)executeTurn(false,'auto')},s.speed==='fast'?35:130);
  }
  async function executeTurn(force=false,source='manual'){
    if(s.busy||s.completed)return;
    if(s.pendingTurn)source='recovery';
    // The first turn after a stopped jackpot must be initiated manually.
    if(source!=='auto'){
      autoStoppedByHit=false;
      autoStopReason='';
    }
    clearTimeout(previewTimer);previewTimer=null;
    if(videoSceneIsPreview)stopSceneVideo();
    turnClipsSeen=new Set();
    s.busy=true;
    const mode=s.mode,lastTurnStarted=Date.now();
    try{
      transactionBase=JSON.parse(JSON.stringify(s));transactionBase.pendingTurn=null;
      turnPlan=s.pendingTurn||planTurn(mode,force);force=turnPlan.force;s.pendingTurn=turnPlan;recovering=source==='recovery';
      if(!storage())toast('저장 공간 제한 · 새로고침 복구 불가 가능');
      render();
      if(mode==='normal')await normalTurn(force);
      else if(mode==='battle')await battleTurn(force);
      else await ltTurn(force);
      // Current winning/battle animation has finished. Then finalize the play lock.
      if(hasReachedComplete())markComplete();
      queueArchive({type:'turn',title:mode,mode,outcome:mode==='normal'?turnPlan.hold.roll:mode==='battle'?(turnPlan.success?'win':'loss'):turnPlan.ltRoll<.25?'7500':turnPlan.ltRoll<.76?'1500':'end',balls:s.payout-transactionBase.payout,spin:s.totalSpins,time:Date.now(),test:force||transactionBase.labChain||Number(s.multiplier)!==1,net:Math.round(s.payout-s.spent)});
      transactionBase=null;turnPlan=null;s.pendingTurn=null;
      const saved=storage();if(saved)flushArchive();else toast('저장 실패 · 기록을 CSV로 보관하세요.');
      if(recovering&&saved)toast('중단된 판정 복원 완료');
      if(s.lastRush&&s.lastRush.time>=lastTurnStarted&&!recovering&&!s.completed)showRushSummary(true);
    }catch(e){
      console.error('GARO simulation error',e);clearInterval(interval);interval=null;
      if(transactionBase){const p=turnPlan;Object.assign(s,transactionBase);s.pendingTurn=p;transactionBase=null;turnPlan=null;}
      s.auto=false;toast('연출 오류 · 다시 회전하면 저장된 판정을 복구합니다.');
    }
    finally{
      recovering=false;s.busy=false;$el.display.classList.remove('is-win','is-ready');
      if(s.mode!=='normal')$el.screenFocus.style.opacity='0';else $el.screenFocus.style.opacity='1';
      render();scheduleAuto();
    }
  }

  function installPWA(){
    if(!document.querySelector('link[rel="manifest"]')){const l=document.createElement('link');l.rel='manifest';l.href='./manifest.webmanifest';document.head.append(l);}
    if(!document.querySelector('link[rel="apple-touch-icon"]')){const l=document.createElement('link');l.rel='apple-touch-icon';l.href='./pwa-icon-192.png';document.head.append(l);}
    if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});
    const row=$('v28Controls');if(!row)return;
    const b=document.createElement('button');b.type='button';b.textContent='홈 화면 설치';row.append(b);
    let promptEvent=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;});
    b.addEventListener('click',async()=>{if(promptEvent){try{await promptEvent.prompt();await promptEvent.userChoice;}catch(e){}promptEvent=null;}else toast('브라우저 메뉴 → 홈 화면에 추가 또는 앱 설치');});
  }

  function hallDay(t){
    const d=new Date(t);if(!Number.isFinite(d.getTime()))return '';
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  }
  function mergeHallArchive(rows){
    const all=new Map(hallArchive.map(h=>[h.id,h]));
    for(const h of rows)if(h.id)all.set(h.id,h);
    hallArchive=[...all.values()];refreshHallDates();if(hallDate!=='session'){updateHallHistory();drawChart();}
  }
  function loadHallArchive(){
    if(!archiveDb)return;
    try{const q=archiveDb.transaction('events','readonly').objectStore('events').getAll();q.onsuccess=()=>mergeHallArchive(q.result);}catch(e){}
  }
  function archivedHallRows(){
    const all=new Map();
    for(const h of [...hallArchive,...s.archiveQueue,...s.hallHits])all.set(h.id||[h.type,h.time,h.spin,h.balls,h.title].join('|'),h);
    return [...all.values()].filter(h=>hallDay(h.time)===hallDate).sort((a,b)=>a.time-b.time||a.spin-b.spin||((a.hitSpin>0?-1:0)-(b.hitSpin>0?-1:0)));
  }
  function refreshHallDates(){
    const sel=$('v29Date');if(!sel)return;
    const yesterday=new Date();yesterday.setDate(yesterday.getDate()-1);
    const dates=new Set([hallDay(Date.now()),hallDay(yesterday.getTime()),...hallArchive.map(h=>hallDay(h.time)),...s.hallHits.map(h=>hallDay(h.time))]);
    const options=[['session','현재 플레이 전체'],...[...dates].filter(Boolean).sort().reverse().map(d=>[d,d.replaceAll('-','/')+(d===hallDay(Date.now())?' · 당일':d===hallDay(yesterday.getTime())?' · 전일':'')])];
    const key=options.map(o=>o[0]).join('|');if(sel.dataset.key===key){sel.value=hallDate;return;}
    sel.replaceChildren();for(const [v,label] of options){const o=document.createElement('option');o.value=v;o.textContent=label;sel.append(o);}sel.dataset.key=key;sel.value=hallDate;
  }
  function groupHallHits(events){
    const out=[];let last=null;
    for(const h of events){
      if(!['normal','charge','battle','lt'].includes(h.type)||!(h.balls>0))continue;
      const initial=h.type==='normal'||h.type==='charge';
      const same=last&&last.spin===h.spin&&(!last.session||!h.session||last.session===h.session)&&last.kind!=='charge';
      if(initial||!same){
        last={kind:initial?h.type:'unknown',spin:h.spin,g:initial&&Number.isFinite(h.hitSpin)&&h.hitSpin>0?h.hitSpin:null,chain:0,balls:0,time:h.time,session:h.session,test:false};out.push(last);
      }
      last.chain+=h.balls===300?1:Math.max(1,Math.round(h.balls/1500));last.balls+=h.balls;last.test=last.test||!!h.test;
    }
    return out;
  }
  function hallBlocks(g){return Number.isFinite(g)?Math.max(0,Math.floor(g/100)):0;}
  function digitalNumber(value,color){
    const digits={'0':[0,1,2,3,4,5],'1':[1,2],'2':[0,1,6,4,3],'3':[0,1,6,2,3],'4':[5,6,1,2],'5':[0,5,6,2,3],'6':[0,5,6,4,2,3],'7':[0,1,2],'8':[0,1,2,3,4,5,6],'9':[0,1,2,3,5,6]};
    const paths=['5,2 22,2 25,5 22,8 5,8 2,5','23,9 26,6 29,9 29,23 26,26 23,23','23,31 26,28 29,31 29,45 26,48 23,45','5,47 22,47 25,50 22,53 5,53 2,50','1,31 4,28 7,31 7,45 4,48 1,45','1,9 4,6 7,9 7,23 4,26 1,23','5,25 22,25 25,28 22,31 5,31 2,28'];
    const text=String(value),ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 '+Math.max(30,text.length*33)+' 56');svg.setAttribute('role','img');svg.setAttribute('aria-label',text);svg.style.cssText='display:block;width:100%;max-width:'+Math.max(48,text.length*35)+'px;height:clamp(34px,7vw,66px);margin-left:auto';
    [...text].forEach((c,i)=>{
      const g=document.createElementNS(ns,'g');g.setAttribute('transform','translate('+i*33+' 0)');
      if(digits[c])for(let j=0;j<7;j++){const p=document.createElementNS(ns,'polygon');p.setAttribute('points',paths[j]);p.setAttribute('fill',digits[c].includes(j)?color:'#212121');g.append(p);}
      else{const t=document.createElementNS(ns,'text');t.setAttribute('x','14');t.setAttribute('y','49');t.setAttribute('fill',color);t.setAttribute('font-size','40');t.setAttribute('text-anchor','middle');t.textContent=c;g.append(t);}
      svg.append(g);
    });return svg;
  }
  function installCounter(row){
    const panel=document.createElement('section');panel.id='v27Counter';
    panel.style.cssText='margin:8px 0;padding:8px;border:1px solid #686868;border-radius:5px;background:#050505;color:#eee;font-variant-numeric:tabular-nums';
    const stamp=document.createElement('div');stamp.id='v29Stamp';stamp.style.cssText='font-size:11px;text-align:center;margin:4px';
    const grid=document.createElement('div');grid.id='v27CounterGrid';grid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px;background:#666;border:1px solid #666';
    const heading=document.createElement('div');heading.id='v30DataHeading';heading.textContent='당첨 이력';heading.className='v29-header';
    const tools=document.createElement('div');tools.style.cssText='display:flex;gap:5px;align-items:center;flex-wrap:wrap;margin:8px 0';
    const date=document.createElement('select');date.id='v29Date';date.style.cssText='min-width:0;max-width:100%;background:#151515;color:#eee;padding:6px';tools.append(date);
    const make=(id,label,fn)=>{const b=document.createElement('button');b.type='button';b.id=id;b.className='v29-button';b.textContent=label;b.onclick=fn;return b;};
    const prev=make('v29Prev','‹',()=>{hallPage++;updateHallHistory();});const next=make('v29Next','›',()=>{hallPage=Math.max(0,hallPage-1);updateHallHistory();});tools.append(prev,next);
    const graph=document.createElement('div');graph.id='v29History';graph.style.cssText='min-height:150px;overflow-x:auto';
    const detail=document.createElement('div');detail.id='v29Detail';detail.style.cssText='min-height:18px;color:#bcbcbc;font-size:11px;padding:4px';
    const buttons=document.createElement('div');buttons.style.cssText='display:flex;gap:3px;margin:8px 0';
    buttons.append(make('v29Graph','당첨 이력',()=>setHallTab('history')),make('v29List','목록',()=>setHallTab('list')),make('v30Slump','슬럼프 그래프',()=>setHallTab('slump')));
    const historyPane=document.createElement('div');historyPane.id='v30HistoryPane';historyPane.append(graph,detail);
    const chartPane=document.createElement('div');chartPane.id='v30ChartPane';chartPane.hidden=true;
    panel.append(stamp,grid,heading,buttons,tools,historyPane,chartPane);row.insertAdjacentElement('afterend',panel);
    const style=document.createElement('style');style.textContent='.v29-header{margin-top:8px;background:linear-gradient(#999,#777 50%,#252525);border:1px solid #888;border-radius:4px;padding:5px;text-align:center;font-weight:bold;color:#f0f0f0;letter-spacing:.06em}.v29-button{flex:1;padding:7px;background:linear-gradient(#777,#292929);color:#eee;border:1px solid #777;border-radius:3px;cursor:pointer;font-size:12px}.v29-button:disabled{opacity:.4}.v29-button.active{background:#008a68;border-color:#16c9a2}.v29-col{padding:0;background:transparent;border:0;color:#eee;min-width:0;font-variant-numeric:tabular-nums;cursor:pointer}.v29-col:focus-visible{outline:2px solid #ffe18c}';document.head.append(style);
    date.onchange=()=>{hallDate=date.value;hallPage=0;hallZoom=false;$('v29ChartZoom').textContent='확대';updateHallHistory();drawChart();if(hallDate!=='session')loadHallArchive();};
    installSlumpControls();refreshHallDates();setHallTab('history');updateCounter();
  }
  function setHallTab(tab){
    if(!['history','list','slump'].includes(tab))return;
    hallTab=tab;hallList=tab==='list';
    const slump=tab==='slump',history=$('v30HistoryPane'),chart=$('v30ChartPane');
    history.hidden=slump;history.style.display=slump?'none':'';
    chart.hidden=!slump;chart.style.display=slump?'block':'none';
    $('v30DataHeading').textContent=slump?'슬럼프 그래프':hallList?'당첨 기록 목록':'당첨 이력';
    for(const [id,value] of [['v29Graph','history'],['v29List','list'],['v30Slump','slump']]){
      const b=$(id),active=tab===value;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
    }
    for(const id of ['v29Prev','v29Next']){$(id).hidden=slump;$(id).style.display=slump?'none':'';}
    if(slump)drawChart();else updateHallHistory();
  }
  function updateCounter(){
    const grid=$('v27CounterGrid');if(!grid)return;
    $('v29Stamp').textContent='최종 갱신 시간: '+new Date().toLocaleString('ko-KR',{hour12:false});
    const initial=Object.values(s.detail).filter(d=>d&&typeof d==='object').reduce((n,d)=>n+(d.symbol||0)+(d.charge||0),0);
    const cells=[['총 당첨 횟수',String(s.totalHits),'#ff4714'],['당첨 확률',s.totalHits?'1/'+(s.totalSpins/s.totalHits).toFixed(1):'—','#ff4714'],['현재 회전수',String(s.currentDry),'#4af7a0'],['총회전수',String(s.totalSpins),'#4af7a0'],['초당 횟수 (v2.6~)',String(initial),'#dedede'],['최대 연속 당첨',String(s.bestChain),'#dedede']];
    grid.replaceChildren();
    for(const [label,val,color] of cells){const c=document.createElement('div');c.style.cssText='padding:7px;background:#050505;min-width:0';const name=document.createElement('small');name.textContent=label;name.style.cssText='font-size:11px;display:block;color:#eee';c.append(name,digitalNumber(val,color));grid.append(c);}
    refreshHallDates();updateHallHistory();
  }
  function updateHallHistory(){
    const root=$('v29History');if(!root||hallTab==='slump')return;
    const groups=groupHallHits(hallDate==='session'?s.hallHits:archivedHallRows());
    if(hallDate==='session')groups.push({kind:'current',g:s.currentDry,chain:s.mode==='normal'?0:s.currentChain,balls:s.mode==='normal'?0:s.chainBalls,spin:s.totalSpins,time:Date.now()});
    const size=10,pages=Math.max(1,Math.ceil(groups.length/size));hallPage=Math.min(hallPage,pages-1);
    const end=Math.max(0,groups.length-hallPage*size),shown=groups.slice(Math.max(0,end-size),end);
    $('v29Prev').disabled=hallPage>=pages-1;$('v29Next').disabled=hallPage===0;$('v29Graph').classList.toggle('active',hallTab==='history');$('v29List').classList.toggle('active',hallTab==='list');
    const note=$('v29Detail');note.textContent=shown.length?'100G / 1칸 · 1000G 이상은 상단 초과 표시 · 과거 녹색 / 현재 금색':'저장된 당첨 이력이 없습니다.';
    root.replaceChildren();if(!shown.length)return;
    if(hallList){
      const table=document.createElement('table');table.style.cssText='width:100%;border-collapse:collapse;font-size:12px;text-align:center';const head=document.createElement('tr');
      for(const label of ['구분','당첨G','연속','출옥']){const th=document.createElement('th');th.textContent=label;head.append(th);}table.append(head);
      for(const h of shown){const tr=document.createElement('tr');tr.style.borderTop='1px solid #333';for(const v of [h.kind==='current'?'현재':h.kind==='charge'?'CHARGE':h.kind==='unknown'?'이전 일부':'도안'+(h.test?' TEST':''),h.g==null?'—':fmt(h.g),fmt(h.chain),fmt(h.balls)+'발']){const td=document.createElement('td');td.style.padding='7px 2px';td.textContent=v;tr.append(td);}table.append(tr);}root.append(table);return;
    }
    const plot=document.createElement('div');plot.style.cssText='display:grid;grid-template-columns:22px repeat(10,minmax(23px,1fr));gap:3px;min-width:282px;align-items:end';
    const axis=document.createElement('div');axis.style.cssText='display:grid;grid-template-rows:repeat(10,12px) 20px 17px;gap:3px;text-align:right;font-size:9px;color:#aaa';for(let n=10;n>=1;n--){const v=document.createElement('span');v.textContent=n;axis.append(v);}for(const t of ['연속','G수']){const v=document.createElement('span');v.textContent=t;axis.append(v);}plot.append(axis);
    for(let i=0;i<10;i++){
      const h=shown[i],col=document.createElement('button');col.type='button';col.className='v29-col';col.style.cssText='display:grid;grid-template-rows:repeat(10,12px) 20px 17px;gap:3px;text-align:center;position:relative';
      const n=hallBlocks(h?.g);for(let j=10;j>=1;j--){const b=document.createElement('span');b.style.cssText='display:block;border-radius:0;background:'+(h&&j<=n?(h.kind==='current'?'#e4b34a':h.kind==='charge'?'#6abafc':'#00e9a1'):'#292929');if(j===10&&n>10){b.textContent='+'+(n-10);b.style.cssText+=';font-size:8px;line-height:12px;color:#080808;font-weight:bold';}col.append(b);}
      const count=document.createElement('b');count.style.cssText='font-size:12px;align-self:center;color:'+(h?.kind==='current'?'#e4b34a':'#eee');count.textContent=h?h.kind==='current'?'현재':String(h.chain):'';
      const g=document.createElement('small');g.style.cssText='font-size:10px;align-self:center;white-space:nowrap;color:'+(h?.kind==='current'?'#e4b34a':h?.kind==='charge'?'#6abafc':'#ddd');g.textContent=h?(h.g==null?'—':fmt(h.g)):'';
      col.append(count,g);col.disabled=!h;if(h){col.title=(h.kind==='current'?'현재':h.kind==='charge'?'CHARGE':'당첨')+' '+(h.g==null?'G 미확인':fmt(h.g)+'G')+' · 연속 '+h.chain;col.onclick=()=>{note.textContent=col.title+' · '+fmt(h.balls)+'발'+(h.test?' · TEST':'');};}plot.append(col);
    }root.append(plot);
  }
  function installSlumpControls(){
    const canvas=$el.chart,chartPane=$('v30ChartPane'),shell=canvas.closest('.chart-shell');
    const oldHeading=shell?.previousElementSibling;
    if(oldHeading?.classList.contains('section-heading')&&oldHeading.textContent.includes('수지 추이'))oldHeading.remove();
    if(shell){shell.style.cssText='height:clamp(235px,68vw,340px);margin:0;position:relative;';chartPane.append(shell);}else chartPane.append(canvas);
    canvas.style.background='#050505';canvas.style.minHeight='0';canvas.style.touchAction='pan-y';
    const bar=document.createElement('div');bar.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:6px;margin:7px 0';
    const title=document.createElement('strong');title.textContent='차구슬 변동';title.style.color='#ddd';
    const zoom=document.createElement('button');zoom.id='v29ChartZoom';zoom.type='button';zoom.className='v29-button';zoom.style.flex='0 0 auto';zoom.textContent='확대';zoom.onclick=()=>{hallZoom=!hallZoom;zoom.textContent=hallZoom?'전체':'확대';drawChart();};
    bar.append(title,zoom);chartPane.prepend(bar);
    const info=document.createElement('div');info.id='v29ChartInfo';info.style.cssText='font-size:11px;color:#b5b5b5;min-height:18px;padding:4px 0';chartPane.append(info);
    canvas.addEventListener('pointerdown',e=>{const a=canvas.getBoundingClientRect(),x=e.clientX-a.left,y=e.clientY-a.top;if(!hallChartCoords.length)return;const p=hallChartCoords.reduce((best,q)=>Math.hypot(q.cx-x,q.cy-y)<Math.hypot(best.cx-x,best.cy-y)?q:best);info.textContent=(hallDate==='session'?fmt(p.spin)+'G':new Date(p.time).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',hour12:false}))+' · 차구슬 '+(p.y>0?'+':'')+fmt(p.y)+'발';});
  }
  async function showRoundDisplay(amount){
    if(recovering||s.speed==='fast')return;
    const rounds=amount===300?2:amount===7500?50:10;
    const panel=document.createElement('div');panel.style.cssText='position:absolute;z-index:45;bottom:7%;left:7%;right:7%;padding:10px;border:1px solid #e8c06e;border-radius:8px;background:#100c06e8;color:#ffe3a0;text-align:center;pointer-events:none';
    const title=document.createElement('b'),value=document.createElement('div'),bar=document.createElement('progress');
    bar.max=rounds;bar.value=0;bar.style.cssText='width:90%;accent-color:#e8b74b';value.style.cssText='font-size:clamp(18px,5vw,32px);font-weight:bold';
    panel.append(title,value,bar);$el.display.append(panel);
    try{
      for(let i=1;i<=rounds;i++){title.textContent=amount===7500?'BONUS '+Math.ceil(i/10)+'/5 · ROUND '+((i-1)%10+1)+'/10':'ROUND '+i+'/'+rounds;value.textContent=fmt(amount*i/rounds)+' / '+fmt(amount)+' BALLS';bar.value=i;await wait(tempo(amount===7500?100:220));}
    }finally{panel.remove();}
  }
  function showRushSummary(auto=false){
    auto=auto===true;
    const r=s.lastRush;if(!r){if(!auto)toast('v2.7 이후 종료 기록이 없습니다.');return;}
    if(auto){setInfo('연속 '+fmt(r.chain)+'회 · '+fmt(r.balls)+'발','RUSH RESULT');return;}
    let d=$('v27Rush');if(!d){d=document.createElement('dialog');d.id='v27Rush';d.className='v26-dialog';document.body.append(d);}
    d.replaceChildren();const h=document.createElement('h2');h.textContent='魔戒 CHANCE · RESULT';const p=document.createElement('p');p.textContent='연속 '+fmt(r.chain)+'회 · 총 '+fmt(r.balls)+'발'+(r.test?' · TEST':'');
    const n=document.createElement('small');n.textContent='v2.7 기록 기준 · 초기 도안 당첨 포함';
    const b=document.createElement('button');b.type='button';b.textContent='확인';b.onclick=()=>{d.close?.();d.removeAttribute('open');};
    d.append(h,p,n,b);if(d.showModal){if(!d.open)d.showModal();}else d.setAttribute('open','');
  }
  function playCustomCue(phase){
    if(phase.includes('剣ブル')){vibrate([250,90,350]);playSoundEffect('cfog_red');}
    else if(phase.includes('先祝')){vibrate([120,60,120,60,300]);audio('celebrate');}
    else if(phase.includes('アツ牙狼')){vibrate([180,70,220]);audio('atsu');}
    else if(phase.includes('先牙狼')){vibrate([90,80,130]);audio('saki');}
    else if(phase.includes('サンセイフラッシュ')){vibrate([100,100,300]);audio('celebrate');}
    else{vibrate(HAPTICS.notice);playSoundEffect('cfog_red');}
  }
  async function normalBackground(){
    if(await playSceneVideo('normal_background',{outcome:'intro'}))return;
    const display=$el.display;
    if(!recovering&&s.speed!=='fast'){
      const a=display.animate?.([{filter:'brightness(.95)'},{filter:'brightness(1.07)'},{filter:'brightness(1)'}],{duration:tempo(1500),easing:'ease-in-out'});
      try{await wait(tempo(1500));}finally{a?.cancel();}
    }else await wait(tempo(1500));
  }
  function planTurn(mode,force){
    const p={mode,force:!!force};
    if(mode==='normal'){
      p.consumeHold=!force&&s.holds.length>0;p.hold=p.consumeHold?s.holds[0]:makeHold(force);
      p.script=customScript(buildNormalScript(p.hold.roll),p.hold);
      if(p.hold.roll==='symbol')p.firstWin=Math.random()<.5;
    }else if(mode==='battle')p.success=force||Math.random()<.5;
    else p.ltRoll=force?0:Math.random();
    return p;
  }
  function statGroup(test=false,batch=false){return s.detail[test?'test':batch?'batch':'live'];}
  function statCue(map,key,hit){const x=map[key]||(map[key]={shown:0,hit:0});x.shown++;if(hit)x.hit++;}
  function countSpin(d,roll){
    d.normal++;d.spent+=250/s.rate;if(roll==='symbol')d.symbol++;if(roll==='charge')d.charge++;
    if(roll!=='miss'){const n=s.currentDry,b=n<=100?'1-100':n<=200?'101-200':n<=300?'201-300':n<=500?'301-500':n<=1000?'501-1000':'1001+';d.bins[b]=(d.bins[b]||0)+1;}
  }
  function cueTrial(roll,target,coverage,multiplier){
    if(roll==='charge')return false;
    const p=multiplier/437.49,q=1-p-multiplier/1749.97;
    const f=target>=1?0:Math.min(1,p*coverage*(1-target)/(target*q));
    return Math.random()<(roll==='symbol'?coverage:f);
  }
  function makeHold(force=false){
    const roll=normalRoll(force),c={...s.custom},m=Number(s.multiplier),cues=[];
    if(c.read!=='none'&&cueTrial(roll,{default:.08,chance:.4,big:.87,hot:1}[c.read]||.08,.7,m))cues.push('C.F.O.G.');
    if(c.notice!=='off'&&cueTrial(roll,{saki:.25,atsu:.45,celebrate:1}[c.notice],.65,m))cues.push(c.notice==='saki'?'先牙狼':c.notice==='atsu'?'アツ牙狼':'先祝');
    if(c.sword&&roll==='symbol'&&Math.random()<.5)cues.push('剣ブル');
    if(c.flash!=='none'&&roll==='symbol'&&Math.random()<(c.flash==='more'?.5:.15))cues.push('サンセイフラッシュ');
    const color=cues.length?(c.hold==='sword'?'剣':c.hold==='garo'?'GARO':c.hold==='both'?(Math.random()<.5?'剣':'GARO'):'赤'):'●';
    return {roll,cues,color,multiplier:m,custom:c};
  }
  function renderHolds(){
    // Legacy queued draws still resolve in order; no new queued draws are added.
    $('probSelect').disabled=s.holds.length>0||s.busy||!!s.pendingTurn||s.mode!=='normal';
    $el.spinRate.disabled=s.busy||!!s.pendingTurn;
    updateCounter();
  }
  function customScript(script,h){
    const c=h.custom||s.custom,cues=h.cues||[];
    // Generic reach remains, but only the conditional draw emits a named custom cue.
    script.scenes=script.scenes.filter(x=>x.key!=='preview_hold'&&(c.read!=='none'||x.key!=='preview_knight'));
    if(cues.length&&script.outcome!=='charge')script.scenes.unshift({key:'preview_hold',phase:cues.join(' · '),ms:2500,customCue:true});
    if(script.outcome==='symbol'&&script.className!=='guaranteed-hit'&&Math.random()<.035)script.revival=true;
    return script;
  }
  async function stopReelsSequential(win,reach){
    const a=win?7:randInt(1,9),c=win||reach?a:randInt(1,9);
    let b=win?7:randInt(1,9);if(!win&&a===b&&b===c)b=b%9+1;
    hideEventArt(true);$el.screenFocus.style.opacity='1';
    const nodes=[...$el.reels.children];
    for(const [i,v] of [[0,a],[2,c],[1,b]]){
      nodes[i].textContent=v;nodes[i].animate?.([{transform:'translateY(-10px)',opacity:.5},{transform:'translateY(0)',opacity:1}],{duration:Math.min(300,tempo(280))});
      await wait(tempo(i===2&&reach?550:200));
    }
  }
  async function showRevival(){
    setInfo('ハズレ…','復活待機');await wait(tempo(1800));
    flash();vibrate(HAPTICS.win);setReels(7,7,7);setInfo('復活 · 도안 당첨','復活大当り');await wait(tempo(2300));
  }
  async function motionFallback(key,ms){
    const art=$el.extremeModeArt;
    const anim=art?.animate?.([{filter:'brightness(.8)',transform:'scale(1)'},{filter:'brightness(1.12)',transform:'scale(1.035)'},{filter:'brightness(.95)',transform:'scale(1)'}],{duration:Math.max(1,tempo(ms)),easing:'ease-in-out'});
    try{await wait(tempo(ms));}finally{anim?.cancel();}
  }
  function installV26(){
    for(const id of ['videoSceneSelect','previewSceneSelect']){const select=$(id);if(select&&!Array.from(select.options).some(o=>o.value==='normal_background')){const o=document.createElement('option');o.value='normal_background';o.textContent='通常背景 · 통상 배경';select.prepend(o);}}
    const root=document.querySelector('.machine-column')||$el.display.parentElement;
    const style=document.createElement('style');
    style.textContent='.v26-controls{padding:10px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#111118;border:1px solid #8e743e;border-radius:10px;margin:8px 0;color:#f2deb0}.v26-controls button,.v26-dialog button,.v26-dialog select{padding:8px;background:#26222a;color:#f5dfb1;border:1px solid #8e743e;border-radius:6px}.v26-dialog{max-width:min(94vw,560px);max-height:88dvh;overflow:auto;background:#15151e;color:#f4e6c7;border:1px solid #bca46b;border-radius:12px;padding:16px}.v26-dialog label{display:grid;gap:4px;margin:9px 0}.v26-dialog pre{white-space:pre-wrap;font-size:12px}';
    document.head.append(style);
    const row=document.createElement('div');row.className='v26-controls';row.id='v28Controls';
    const btn=(label,fn,id)=>{const b=document.createElement('button');b.type='button';b.textContent=label;if(id)b.id=id;b.addEventListener('click',fn);return b;};
    const dialog=document.createElement('dialog');dialog.className='v26-dialog';document.body.append(dialog);
    const open=()=>{if(dialog.showModal){if(!dialog.open)dialog.showModal();}else dialog.setAttribute('open','');};
    const close=()=>{if(dialog.close)dialog.close();else dialog.removeAttribute('open');};
    const heading=document.createElement('h3');const body=document.createElement('div');dialog.append(heading,body,btn('닫기',close));
    function customMenu(){
      heading.textContent='演出 CUSTOM · 실기 명칭 기반';body.replaceChildren();
      const fields=[['read','先読み信頼度',[['default','デフォルト'],['chance','チャンス 40%'],['big','大チャンス 87%'],['hot','激アツ · 초찬스'],['none','先読みなし']]],['notice','先示唆',[['off','OFF'],['saki','先牙狼 25%'],['atsu','アツ牙狼 45%'],['celebrate','先祝 · 초찬스']]],['hold','保留変化',[['default','デフォルト'],['both','牙狼剣・GARO'],['sword','牙狼剣'],['garo','GARO']]],['flash','サンセイフラッシュ',[['default','デフォルト'],['more','多め'],['none','なし']]]];
      for(const [key,title,opts] of fields){const l=document.createElement('label');l.textContent=title;const select=document.createElement('select');for(const [v,t] of opts){const o=document.createElement('option');o.value=v;o.textContent=t;select.append(o);}select.value=s.custom[key];select.addEventListener('change',()=>{s.custom[key]=select.value;storage();});l.append(select);body.append(l);}
      const l=document.createElement('label');const check=document.createElement('input');check.type='checkbox';check.checked=s.custom.sword;check.addEventListener('change',()=>{s.custom.sword=check.checked;storage();});l.append('剣ブル 설정',check);body.append(l);
      const note=document.createElement('p');note.textContent='신뢰도는 공개 자료의 목표치, 출현 빈도와 초찬스 100% 처리는 시뮬레이터 가정입니다. 새 회전부터 변경된 커스텀을 적용합니다. 기존에 저장된 보류 결과는 순서대로 소비됩니다.';body.append(note);open();
    }
    function statsMenu(){
      heading.textContent='상세 통계 · v2.6 이후';body.replaceChildren();const pre=document.createElement('pre');
      const pct=(a,b)=>b?(100*a/b).toFixed(1)+'%':'—';
      pre.textContent=Object.entries({live:'일반 플레이',batch:'1,000회 실험',test:'강제·배수 테스트'}).map(([k,t])=>{const d=s.detail[k];return t+'\n회전 '+d.normal+' / 도안 '+d.symbol+' / CHARGE '+d.charge+'\n도안 확률 '+(d.symbol?'1/'+(d.normal/d.symbol).toFixed(1):'—')+'\n1차 '+d.firstWin+'/'+d.firstTry+' ('+pct(d.firstWin,d.firstTry)+') / 극한 '+d.extWin+'/'+d.extTry+' ('+pct(d.extWin,d.extTry)+')\nLT 지속 '+pct(d.ltKeep,d.ltTry)+' / 7500 '+pct(d.lt7500,d.ltTry)+'\n수지 '+Math.round(d.paid-d.spent)+'발\n리치 '+Object.entries(d.reach).map(([k,x])=>labelScene(k)+' '+x.hit+'/'+x.shown).join(', ')+'\n예고 '+Object.entries(d.cue).map(([k,x])=>k+' '+x.hit+'/'+x.shown).join(', ')+'\n당첨 G '+Object.entries(d.bins).map(([k,v])=>k+': '+v).join(', ');}).join('\n\n');body.append(pre);
      body.append(btn('CSV 저장',exportStats),btn('전체 이력 CSV',exportArchive));open();
    }
    function exportStats(){
      const rows=[['group','metric','value','denominator']];
      for(const k of ['live','batch','test']){const d=s.detail[k];for(const [metric,v] of Object.entries(d)){if(typeof v==='number')rows.push([k,metric,v,'']);else for(const [name,x] of Object.entries(v))rows.push([k,metric+':'+name,typeof x==='number'?x:x.hit,typeof x==='number'?'':x.shown]);}}
      for(const h of s.history)rows.push([h.test?'test_history':'history',h.title,h.balls,h.hitSpin??'']);
      const csv='\uFEFF'+rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n');
      const u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download='garo12-v26-stats.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),5000);
    }
    row.append(btn('CUSTOM',customMenu),btn('상세 통계',statsMenu),btn('전체화면',async()=>{
      if(document.fullscreenElement){await document.exitFullscreen?.();return;}
      try{if(document.documentElement.requestFullscreen){await document.documentElement.requestFullscreen();return;}}catch(e){}
      document.body.classList.toggle('zoom-mode');root.scrollIntoView({block:'start'});setTimeout(drawChart,120);
    }));
    row.append(btn('RUSH 결과',showRushSummary),btn('전체 기록 CSV',exportArchive));
    root.prepend(row);installCounter(row);renderHolds();
  }

  function simulateBatch(){
    if(s.completed){toast('컴플리트 종료 상태입니다. 기록 초기화 후 다시 시작하세요.');return;}
    if(s.busy||s.pendingTurn||s.mode!=='normal'){toast('통상 상태에서만 1,000회 실험할 수 있습니다.');return;}
    autoStoppedByHit=false;autoStopReason='';
    if(s.auto)toggleAuto(false);
    if(s.holds.length){toast('이전 버전에 남은 보류를 일반 회전으로 먼저 소진한 후 통계 실험을 시작하세요.');return;}
    s.busy=true;const before=s.payout;const batch=statGroup(Number(s.multiplier)!==1,true);batchActive=true;
    let processed=0;
    for(let i=1;i<=1000;i++){
      processed=i;
      s.totalSpins++;s.currentDry++;s.spent+=250/s.rate;updateMinNet();
      const roll=normalRoll(false);countSpin(batch,roll);const beforeSpinPayout=s.payout;
      if(roll!=='miss')addPoint(true);
      if(roll==='charge'){
        const hitSpin=s.currentDry;s.currentDry=0;s.payout+=300;s.chargeHits++;s.totalHits++;s.lastPayout=300;
        record('charge','GARO CHARGE · 2R',300,false,hitSpin);
      }else if(roll==='symbol'){
        const hitSpin=s.currentDry;s.currentDry=0;addPayout(1500,1);
        record('normal','액정 도안 당첨 · 10R',1500,false,hitSpin);
        if(!hasReachedComplete())batch.firstTry++;
        if(!hasReachedComplete()&&Math.random()<.5){batch.firstWin++;batch.extTry++;
          s.battleEntries++;
          if(Math.random()<.5){batch.extWin++;
            addPayout(7500,5);s.ltEntries++;record('lt','극한 7500 승리 · LT 진입',7500);
            let keep=true,guard=0;
            while(keep&&guard++<10000&&!hasReachedComplete()){
              const lt=Math.random();batch.ltTry++;if(lt<.76)batch.ltKeep++;if(lt<.25)batch.lt7500++;
              if(lt<.25){addPayout(7500,5);record('lt','마계 CHANCE · 7,500발 연속',7500)}
              else if(lt<.76){addPayout(1500,1);record('lt','마계 CHANCE · 1,500발 지속',1500)}
              else {addPayout(1500,1);record('lt','마계 CHANCE · 1,500발 종료',1500);keep=false}
            }
          }else{addPayout(1500,1);record('battle','극한 7500 배틀 종료',1500)}
        }
        finishChain();
      }
      queueArchive({type:'batch_turn',title:'batch',mode:'normal',outcome:roll,balls:s.payout-beforeSpinPayout,spin:s.totalSpins,time:Date.now(),test:Number(s.multiplier)!==1,net:Math.round(s.payout-s.spent)});
      if(i%8===0)addPoint(true);
      if(hasReachedComplete())break;
    }
    batchActive=false;s.busy=false;s.mode='normal';s.labChain=false;
    if(hasReachedComplete()){
      markComplete();setInfo('MY 95,000발 · 컴플리트 달성','COMPLETE');
    }else{
      randomReels();$el.focusKicker.textContent='FAST SIMULATION';$el.focusSub.textContent='1000 SPINS COMPLETED';
      setInfo('1,000회 통계 실험 완료','SIMULATION COMPLETE');
      toast(`${fmt(processed)}회 완료 · 총 출구슬 +${fmt(s.payout-before)}발`);
    }
    addPoint(true);render();flushArchive();
  }
  function toggleAuto(value=!s.auto){
    if(s.completed){toast('컴플리트 종료 상태입니다. 기록을 초기화하세요.');return;}
    if(value&&autoStoppedByHit){
      toast('당첨 후 다음 단계는 회전 시작/PUSH 버튼으로 수동 진행해주세요.');
      return;
    }
    s.auto=value;
    if(!s.auto){clearTimeout(autoTimer);autoTimer=null;}
    render();
    if(s.auto&&!s.busy)scheduleAuto();
  }
  function reset(){
    if(s.busy||s.pendingTurn){toast('연출 및 복구 종료 후 초기화할 수 있습니다.');return;}
    if(!confirm('현재 회전 기록·출구슬·수지 그래프를 초기화할까요? 장기 보관 이력은 유지됩니다.'))return;
    const settings={speed:s.speed,rate:s.rate,multiplier:s.multiplier,sound:s.sound,volume:s.volume,vibration:s.vibration,custom:{...s.custom},videoEnabled:s.videoEnabled,officialVideosEnabled:s.officialVideosEnabled,extremeNotify:s.extremeNotify,ltPresentation:s.ltPresentation,detail:blankStats(),autoHold:false,archiveQueue:s.archiveQueue};
    Object.assign(s,fresh(),settings);s.hallHits=[];s.hallSession='session-'+Date.now()+'-'+Math.random().toString(36).slice(2);hallDate='session';hallPage=0;hallZoom=false;$('v29ChartZoom').textContent='확대';setHallTab('history');clearTimeout(autoTimer);autoTimer=null;
    autoStoppedByHit=false;autoStopReason='';clearShow();randomReels();
    $el.focusKicker.textContent='THE GOLDEN KNIGHT';$el.focusSub.textContent='黄金の運命を切り拓け';
    setInfo('중앙 버튼 또는 SPACE로 시작','READY TO SPIN');
    render();toast('기록을 초기화했습니다.');
  }
  // Mobile/desktop browsers require a user gesture to unlock audio.
  // The first tap/keypress resumes the shared AudioContext; no file picker is needed.
  function unlockAudioOnGesture(){
    if(!s.sound)return;
    try{
      const Ctx=window.AudioContext||window.webkitAudioContext;
      if(!Ctx)return;
      audioCtx ||= new Ctx();
      if(audioCtx.state==='suspended') audioCtx.resume().catch(()=>{});
    }catch(e){}
  }
  document.addEventListener('pointerdown',unlockAudioOnGesture,{passive:true});
  document.addEventListener('keydown',unlockAudioOnGesture);
  $('spinButton').addEventListener('click',()=>executeTurn());
  $('swordButton').addEventListener('click',()=>{if(s.completed)return;if(consumeScenePush())return;if(s.busy){audio('tap');flash();return;}executeTurn();});
  $('forceWin').addEventListener('click',()=>{if(s.completed)return;if(s.busy){toast('연출이 끝난 뒤 테스트하세요.');return;}toast('TEST · 이번 판정은 강제 성공으로 처리합니다.');executeTurn(true);});
  $('rushDirect').addEventListener('click',()=>{
    if(s.busy||s.pendingTurn||s.completed){toast(s.completed?'컴플리트 종료 상태입니다.':'연출 종료 후 LT 직행할 수 있습니다.');return;}
    autoStoppedByHit=false;autoStopReason='';
    s.mode='lt';s.labChain=true;s.ltEntries++;s.currentChain=0;s.chainBalls=0;s.testEvents++;
    setInfo('TEST · LT 직행 · 지급구슬 없음','MAKAI CHANCE LT');
    render();toast('TEST · LT 직행 (당첨 구슬은 부여되지 않습니다)');
  });
  $('batchTest').addEventListener('click',simulateBatch);
  $('autoToggle').addEventListener('click',()=>toggleAuto());
  $('resetStats').addEventListener('click',reset);
  $('spinRate').addEventListener('change',e=>{
    const n=Number(e.target.value);s.rate=Number.isFinite(n)?Math.min(40,Math.max(5,n)):17;render();toast('회전율 설정이 저장되었습니다.');
  });
  $('probSelect').addEventListener('change',e=>{s.multiplier=Number(e.target.value);render();toast(s.multiplier===1?'실제 확률로 변경':'테스트 확률 배수가 적용되었습니다.');});
  document.querySelectorAll('[data-speed]').forEach(btn=>btn.addEventListener('click',()=>{s.speed=btn.dataset.speed;render();}));
  $('soundToggle').addEventListener('click',()=>{s.sound=!s.sound;syncVideoSound();if(s.sound)unlockAudioOnGesture();render();audio('tap');if(s.sound)toast('효과음 ON · 음향 설정에서 테스트할 수 있습니다.');});
  $('extremeNotify').addEventListener('change',e=>{s.extremeNotify=e.target.value;render();toast('극한7500 고지 연출 변경');});
  $('ltPresentation').addEventListener('change',e=>{s.ltPresentation=e.target.value;render();toast('LT 연출 모드 변경 · 당첨 확률 동일');});
  $('previewSceneButton').addEventListener('click',()=>{
    if(s.busy||s.completed){toast('연출 중 또는 컴플리트 상태에서는 미리보기 불가');return;}
    const key=$('previewSceneSelect').value;
    if(!EVENT_KEYS.includes(key))return;
    clearTimeout(previewTimer);
    showEventArt(key);
    $el.screenFocus.style.opacity='0';
    $el.battleOverlay.hidden=true;
    // Preview button sits below the cabinet on mobile; bring the game screen into view.
    document.querySelector('.machine-column')?.scrollIntoView({behavior:'smooth',block:'start'});
    $el.banner.textContent='演出 PREVIEW · '+key.toUpperCase();
    $el.screenMessage.textContent='테스트 미리보기 · 추첨/기록 영향 없음';
    previewTimer=setTimeout(()=>{if(s.busy)return;syncIdleEventArt();phaseView();
      if(s.mode==='normal')setInfo('중앙 버튼 또는 SPACE로 시작','READY TO SPIN');
    },4200);
  });
  $('viewToggle').addEventListener('click',()=>{
    document.body.classList.toggle('zoom-mode');
    $('viewToggle').querySelector('small').textContent=document.body.classList.contains('zoom-mode')?'축소':'확대';
    setTimeout(drawChart,120);
  });
  document.addEventListener('keydown',e=>{
    if(e.code!=='Space'||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
    if(['INPUT','SELECT','TEXTAREA','BUTTON'].includes(document.activeElement?.tagName))return;
    e.preventDefault();executeTurn();
  });
  window.addEventListener('pagehide',()=>{stopSceneVideo();Object.values(importedVideoUrls).forEach(u=>URL.revokeObjectURL(u));});
  window.addEventListener('resize',drawChart);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&s.auto)toggleAuto(false)});
  // Open browser bookmarks with their stored state but do not resume autoplay.
  $el.spinRate.value=s.rate;$el.probSelect.value=s.multiplier;
  if(s.mode==='normal'){
    randomReels();$el.focusKicker.textContent='THE GOLDEN KNIGHT';$el.focusSub.textContent='黄金の運命を切り拓け';
  }
  // The existing large HTML contains embedded media; update visible version labels without rewriting assets.
  document.title=document.title.replace(/v2\.[23456789]\b/g,'v3.0');
  const versionWalker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  for(let n=versionWalker.nextNode();n;n=versionWalker.nextNode()){
    if(!n.parentElement?.closest('script,style,textarea')&&/v2\.[23456789]\b/.test(n.nodeValue))n.nodeValue=n.nodeValue.replace(/v2\.[23456789]\b/g,'v3.0');
  }
  installVibrationControls();
  installV26();
  installPWA();
  initArchive();
  render();
  window.addEventListener('online',()=>{youtubeRetryAt=0;ensureYouTubeAPI();flushArchive();});
  if(s.pendingTurn&&!s.completed)executeTurn(false,'recovery');
})();
