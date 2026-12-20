import LiveScores from "./LiveScores";
import { useEffect, useMemo, useState } from 'react';

import {
  ArrowRight,
  ArrowUpRight,
  Play,
  Menu,
  X,
  Search,
  Film,
  Trophy,
  Newspaper,
  Youtube,
  Instagram,
  Facebook,
  Plus,
  Pencil,
  Trash2,
  LogOut,
  LayoutDashboard,
  ExternalLink,
  Image as ImageIcon,
  Settings,
  FileText,
  Upload,
  Save,
  Globe,
  LockKeyhole,
  Eye,
  EyeOff,
  Share2,
  MessageCircle,
  Phone,
  Mail,
  UserRound,
  Bookmark,
  Users,
  UsersRound,
  TrendingUp,
  RefreshCw,
} from 'lucide-react';

import { supabase, hasSupabase } from './lib/supabase';
import StudioStatistics from './StudioStatistics';

import { demoPosts, defaultSettings } from './data';

const cats = ['All','Premier League','La Liga','Serie A','Bundesliga','Ligue 1','Champions League','Transfers','Injuries']
const footballCats = cats.filter(c=>c!=='All')
const adminPath = ()=>location.pathname.startsWith('/admin')
const hasPasswordRecoveryCallback = ()=>{
  const url = new URL(window.location.href);
  const hash = url.hash.startsWith('#') ? url.hash.slice(1) : url.hash;
  const hashParams = new URLSearchParams(hash);
  return url.searchParams.has('code')
    || url.searchParams.get('type') === 'recovery'
    || hashParams.get('type') === 'recovery';
}
const privacyPath = ()=>location.pathname === '/privacy'
const termsPath = ()=>location.pathname === '/terms'
const CONTACT_PHONE = '0788834961'
const CONTACT_EMAIL = 'jeannzabarankize@gmail.com'
const WHATSAPP_URL = 'https://wa.me/250788834961'
const dateText = d=>new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})
const blank = {title:'',category:'Premier League',excerpt:'',content:'',image_url:'',video_url:'',featured:false}
const getYoutubeId = url=>url?.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([^&?/]+)/)?.[1]

function Brand({settings}){const word=settings.logo_text||'REALDOCS';return <a className="brand" href="/"><span className="brand-real">{word.slice(0,4)}</span><span className="brand-docs">{word.slice(4)||'DOCS'}</span><i>.</i></a>}

function Header({settings}){const[open,setOpen]=useState(false);
useEffect(()=>{const close=e=>{if(e.key==='Escape')setOpen(false)};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[]);
return <header className="site-header"><button className="mobile-toggle" type="button" onClick={()=>setOpen(!open)} aria-label={open?'Close navigation menu':'Open navigation menu'} aria-expanded={open} aria-controls="primary-navigation">{open?<X/>:<Menu/>}</button><Brand settings={settings}/><nav id="primary-navigation" aria-label="Main navigation" className={open?'nav-links nav-open':'nav-links'}>{[['Home','#home'],['Latest','#documentary'],['Livescore','#live'],['Football','#sports'],['News','#news'],['About','#about']].map(([n,h])=><a key={n} href={h} onClick={()=>setOpen(false)}>{n}</a>)}</nav><a className="account-cta" href="/account"><UserRound size={16}/> My Account</a></header>}

function Heading({eyebrow,title,description}){return <div className="section-heading"><div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2>{description&&<p className="section-description">{description}</p>}</div></div>}

function StoryCard({post,onOpen}){return <article className="story-card" onClick={()=>onOpen(post)} tabIndex="0" onKeyDown={e=>e.key==='Enter'&&onOpen(post)}><div className="story-image"><img src={post.image_url||'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=1200'} alt="" loading="lazy"/><span className="category-tag">{post.category}</span>{post.video_url&&<span className="play-button"><Play fill="currentColor" size={17}/></span>}</div><div className="story-copy"><p className="story-date">{dateText(post.created_at)}</p><h3>{post.title}</h3><p>{post.excerpt}</p><button className="read-link" onClick={e=>{e.stopPropagation();
onOpen(post)}}>{post.video_url?'Watch video':'Read article'} <ArrowUpRight size={15}/></button></div></article>}

function StoryModal({post,onClose}){
const id=getYoutubeId(post.video_url);
const [counts,setCounts]=useState({views:0,likes:0});
const [comments,setComments]=useState([]);
const [liked,setLiked]=useState(false);
const [comment,setComment]=useState('');
const [notice,setNotice]=useState('');
const [busy,setBusy]=useState(false);
useEffect(()=>{
 if(!post||!supabase)return;
 let consented=false;try{consented=localStorage.getItem('realdocs-analytics-consent')==='accepted'}catch{}
 let visitor=null;try{visitor=localStorage.getItem('realdocs_visitor_id')}catch{}
 if(!visitor&&consented){visitor=crypto.randomUUID();try{localStorage.setItem('realdocs_visitor_id',visitor)}catch{}}
 const viewedKey=`realdocs_viewed_${post.id}`;
 if(consented&&visitor&&!sessionStorage.getItem(viewedKey)){
  supabase.from('post_views').insert({post_id:post.id,visitor_id:visitor}).then(()=>sessionStorage.setItem(viewedKey,'1'));
 }
 const load=async()=>{
  const [{count:views},{count:likes},{data:cs}]=await Promise.all([
   supabase.from('post_views').select('id',{count:'exact',head:true}).eq('post_id',post.id),
   supabase.from('post_likes').select('id',{count:'exact',head:true}).eq('post_id',post.id),
   supabase.from('post_comments').select('id,display_name,body,created_at').eq('post_id',post.id).order('created_at',{ascending:false}).limit(100)
  ]);
  setCounts({views:views||0,likes:likes||0});setComments(cs||[]);
  if(visitor){const {data:myLike}=await supabase.rpc('has_liked',{p_post:String(post.id),p_visitor:String(visitor)});setLiked(myLike===true)}else setLiked(false);
 };
 load();
},[post]);
const toggleLike=async()=>{
 if(!supabase||!post)return;
 let visitor=localStorage.getItem('realdocs_visitor_id');
 if(!visitor){visitor=crypto.randomUUID();localStorage.setItem('realdocs_visitor_id',visitor)}
 setBusy(true);
 if(liked){const {error}=await supabase.rpc('unlike_post',{p_post:String(post.id),p_visitor:String(visitor)});if(!error){setLiked(false);setCounts(c=>({...c,likes:Math.max(0,c.likes-1)}))}}
 else{const {error}=await supabase.from('post_likes').insert({post_id:post.id,visitor_id:visitor});if(!error){setLiked(true);setCounts(c=>({...c,likes:c.likes+1}))}else setNotice('Could not save your like. Please try again.')}
 setBusy(false);
};
const sendComment=async e=>{
 e.preventDefault();if(!supabase||!post||!comment.trim())return;
 setBusy(true);
 const {data,error}=await supabase.from('post_comments').insert({post_id:post.id,display_name:'REALDOCS Reader',body:comment.trim()}).select('id,display_name,body,created_at').single();
 if(error)setNotice('Could not submit your comment. Please try again.');
 else{setComments(c=>[data,...c]);setComment('');setNotice('Your comment has been submitted.')}
 setBusy(false);
};
if(!post)return null;
return <div className="modal-backdrop" onClick={onClose}><div className="story-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={onClose}><X/></button>{id?<div className="video-frame"><iframe src={`https://www.youtube.com/embed/${id}`} title={post.title} allowFullScreen/></div>:<img className="modal-image" src={post.image_url} alt=""/>}<div className="modal-body"><p className="eyebrow">{post.category} {dateText(post.created_at)}</p><h2>{post.title}</h2><p>{post.excerpt}</p>{post.content&&<div className="story-full-content">{post.content.split(/\r?\n/).map((paragraph,index)=>paragraph.trim()?<p key={index}>{paragraph}</p>:<br key={index}/>)}
</div>}{post.video_url&&<a className="gold-button" href={post.video_url} target="_blank" rel="noreferrer">Watch video <ExternalLink size={15}/></a>}
<div className="share-row"><span>Share:</span><a href={`https://wa.me/?text=${encodeURIComponent(post.title+' '+location.origin+'/?post='+post.id)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a><a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(location.origin+'/?post='+post.id)}`} target="_blank" rel="noopener noreferrer">Facebook</a><a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(location.origin+'/?post='+post.id)}`} target="_blank" rel="noopener noreferrer">X</a><button type="button" onClick={e=>{const b=e.currentTarget,u=location.origin+'/?post='+post.id;if(navigator.share){navigator.share({title:post.title,url:u}).catch(()=>{})}else if(navigator.clipboard){navigator.clipboard.writeText(u).then(()=>{b.textContent='Copied!'})}}}>Copy / Share link</button></div><div className="engagement-panel"><div className="engagement-counts"><span><Eye size={16}/> {counts.views} Views</span><span><MessageCircle size={16}/> {comments.length} Comments</span><span role="button" tabIndex={0} aria-pressed={liked} aria-label={liked?'Unlike this story':'Like this story'} title={liked?'Click to unlike':'Click to like'} style={{cursor:'pointer',color:liked?'#e5484d':undefined,opacity:busy?.6:1,userSelect:'none'}} onClick={()=>{if(!busy)toggleLike()}} onKeyDown={e=>{if((e.key==='Enter'||e.key===' ')&&!busy){e.preventDefault();toggleLike()}}}>♥ {counts.likes} Likes</span></div><button className="outline-button" onClick={async()=>{if(!supabase){setNotice('Supabase is not connected.');return}const {data:{user}}=await supabase.auth.getUser();if(!user){setNotice('Sign in or create an account to save this story.');return}const {error}=await supabase.from('saved_stories').upsert({user_id:user.id,post_id:post.id},{onConflict:'user_id,post_id'});setNotice(error?'Could not save this story.':'Story saved to your account.')}}><Bookmark size={15}/> Save story</button></div>
<form className="comment-form" onSubmit={sendComment}><label htmlFor="story-comment">Write a comment</label><textarea id="story-comment" rows="3" value={comment} onChange={e=>setComment(e.target.value)} maxLength={2000} required placeholder="Share your thoughts..."/><button className="gold-button" disabled={busy||!comment.trim()}>Post comment</button></form>{notice&&<p className="form-message">{notice}</p>}<div className="comment-list"><h3>Comments ({comments.length})</h3>{comments.map(c=><div className="comment-item" key={c.id}><strong>{c.display_name}</strong><p>{c.body}</p><small>{dateText(c.created_at)}</small></div>)}{!comments.length&&<p>No comments yet.</p>}</div>
</div></div></div>}

function LegalPage({type,settings}){
const privacy=type==='privacy';
const contactEmail=settings.contact_email||CONTACT_EMAIL;
return <div className="legal-page"><header className="legal-header page-wrap"><Brand settings={settings}/><a className="back-link" href="/">← Back to REALDOCS</a></header><main className="legal-content page-wrap"><p className="eyebrow">REALDOCS · WEBSITE INFORMATION</p><h1>{privacy?'Privacy Policy':'Terms of Service'}</h1><p className="legal-updated">Last updated: 28 November 2026</p>{privacy?<><h2>1. About this policy</h2><p>This Privacy Policy explains how REALDOCS handles information when you visit this website, contact us through the published email or WhatsApp links, or use the website's features.</p><h2>2. Information we may process</h2><p>Visitors can create a customer account using the registration page. Account details are processed by Supabase Authentication. If you contact us by email or WhatsApp, the information you include (such as your name, contact details and message) is handled by that service and by us to respond. The hosting and database providers may process basic technical information needed to operate, secure and troubleshoot the website, such as browser details, device information and server logs.</p><h2>3. How information is used</h2><p>Information may be used to respond to enquiries, operate and improve the website, protect the website and its administrator account, and maintain content and service reliability.</p><h2>4. Service providers and external links</h2><p>The website uses Supabase for database, authentication and media services. Cloudflare may provide website hosting, delivery and security services. These providers may process technical information needed to operate and protect the website. Links to services such as YouTube, Instagram, Facebook and WhatsApp are controlled by those providers and may be subject to their own privacy policies. When a YouTube video is embedded or played, YouTube may receive technical information about your visit.</p><h2>5. Cookies and authentication</h2><p>Visitors can browse public content without an account. Customer and administrator sign-in sessions are managed securely through Supabase Authentication.</p><h2>6. Sharing and retention</h2><p>REALDOCS does not intend to sell personal information. Information is retained only for as long as reasonably needed for the purposes described above, to maintain records, or to meet applicable obligations.</p><h2>7. Your choices and contact</h2><p>For questions or requests about information you have sent to REALDOCS, contact us at <a href={'mailto:'+contactEmail}>{contactEmail}</a> or <a href={'tel:+250788834961'}>{CONTACT_PHONE}</a>.</p><h2 id="analytics">8. Google Analytics and cookies</h2><p>REALDOCS uses first-party analytics to record website page views and visitor activity in its database. These analytics run only after you accept optional analytics. If a Google Analytics 4 measurement ID is configured, its script is also loaded only after you accept. Google may process information such as pages visited, approximate location, device and browser information, and interactions. If you reject optional analytics, neither first-party analytics tracking nor Google Analytics will run. You can change your choice at any time using the Cookie settings control on the website. Google processes information collected through its services under its own terms and privacy policy.</p><h2>9. Advertising and Google AdSense</h2><p>REALDOCS may display advertisements served by Google AdSense. Google and its partners may use cookies and similar technologies to show ads based on your visits to this and other websites. You can learn how Google uses information from sites that use its services at <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noreferrer">policies.google.com/technologies/partner-sites</a>, and you can manage or opt out of personalised advertising at <a href="https://adssettings.google.com" target="_blank" rel="noreferrer">adssettings.google.com</a>.</p><h2>10. Changes</h2><p>This policy may be updated as the website or its services change. The latest version will be published on this page.</p></>:<><h2>1. Using this website</h2><p>By accessing REALDOCS, you agree to use the website lawfully and respectfully. Do not attempt to disrupt the website, bypass security, upload malicious material, or misuse the administrator area.</p><h2>2. Content and intellectual property</h2><p>Unless otherwise stated, website design, branding, written material and original media published by REALDOCS are protected by applicable intellectual property laws. You may share links to public pages. You must not reproduce, republish, sell or redistribute content without permission from the relevant rights holder.</p><h2>3. Third-party content and links</h2><p>Some videos, images, links or services may be provided by third parties. Those providers are responsible for their own content, availability and terms. REALDOCS does not control external websites.</p><h2>4. Information only; availability</h2><p>Content is provided for general information and documentary purposes. We aim for accuracy but do not guarantee that every item is complete, current or error-free. Website access and features may occasionally be interrupted or changed.</p><h2>5. Acceptable use</h2><p>You agree not to use this website to violate laws, infringe another person's rights, distribute harmful code, or interfere with other visitors' access.</p><h2>6. Limitation</h2><p>To the extent permitted by applicable law, REALDOCS is not responsible for losses arising from reliance on website content, third-party services, or temporary service interruptions.</p><h2>7. Changes and contact</h2><p>These terms may be updated when necessary. Questions can be sent to <a href={'mailto:'+contactEmail}>{contactEmail}</a> or <a href={'tel:+250788834961'}>{CONTACT_PHONE}</a>.</p></>}</main><footer className="legal-footer page-wrap">© {new Date().getFullYear()} REALDOCS · <a href="/privacy">Privacy Policy</a> · <a href="/terms">Terms of Service</a></footer></div>
}
function AnalyticsConsent(){
  const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID;
  const [choice,setChoice] = useState(()=>{
    try { return localStorage.getItem('realdocs-analytics-consent') || ''; }
    catch { return ''; }
  });
  const [visible,setVisible] = useState(false);

  useEffect(()=>{
    if (measurementId) {
      window['ga-disable-'+measurementId] = choice !== 'accepted';
    }

    const excluded = () =>
      location.pathname.startsWith('/admin') ||
      location.pathname.startsWith('/account');

    if (choice === 'accepted' && typeof window.loadAdSense === 'function') window.loadAdSense();

    if (choice !== 'accepted' || excluded()) return;

    if (measurementId && !document.getElementById('realdocs-ga-script')) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function(){window.dataLayer.push(arguments)};
      window.gtag('js',new Date());
      window.gtag('config',measurementId);

      const script = document.createElement('script');
      script.id = 'realdocs-ga-script';
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
      document.head.appendChild(script);
    }

    const getStoredId = (storage,key) => {
      try {
        let value = storage.getItem(key);
        if (!value) {
          value = crypto.randomUUID
            ? crypto.randomUUID()
            : 'rd-'+Date.now()+'-'+Math.random().toString(36).slice(2);
          storage.setItem(key,value);
        }
        return value;
      } catch {
        return null;
      }
    };

    const visitorId = getStoredId(localStorage,'realdocs-visitor-id');
    const sessionId = getStoredId(sessionStorage,'realdocs-session-id');

    let lastPath = '';
    let lastHeartbeat = Date.now();

    const recordEvent = (eventType) => {
      if (excluded()) return;
      if (eventType === 'heartbeat' && document.visibilityState !== 'visible') return;

      const pagePath = location.pathname;

      if (eventType === 'page_view' && pagePath === lastPath) return;
      if (eventType === 'page_view') lastPath = pagePath;

      if (!supabase || !visitorId || !sessionId) return;

      supabase.from('site_analytics_events').insert({
        visitor_id: visitorId,
        session_id: sessionId,
        event_type: eventType,
        page_path: pagePath,
        page_title: document.title || ''
      }).then(({error}) => {
        if (error) console.warn('REALDOCS analytics event was not saved:',error.message);
      });
    };

    recordEvent('page_view');

    const tracker = window.setInterval(()=>{
      if (excluded()) return;

      if (location.pathname !== lastPath) {
        recordEvent('page_view');
      }

      if (Date.now() - lastHeartbeat >= 60000) {
        recordEvent('heartbeat');
        lastHeartbeat = Date.now();
      }
    },5000);

    return () => window.clearInterval(tracker);
  },[choice,measurementId]);

  if (adminPath() || location.pathname.startsWith('/account')) return null;

  const save = value => {
    try { localStorage.setItem('realdocs-analytics-consent',value); }
    catch {}
    setChoice(value);
    setVisible(false);
  };

  return <>
    {(choice === '' || visible) && <div className="cookie-consent" role="dialog" aria-label="Cookie and analytics preferences">
      <div>
        <strong>Privacy preferences</strong>
        <p>REALDOCS uses optional analytics and advertising cookies to understand website visits, improve the site and show ads (Google AdSense). They only run if you accept. You can change this choice later.</p>
        <a href="/privacy#analytics">Read our Privacy Policy</a>
      </div>
      <div className="cookie-actions">
        <button onClick={()=>save('rejected')}>Reject optional</button>
        <button className="gold-button" onClick={()=>save('accepted')}>Accept analytics &amp; ads</button>
      </div>
    </div>}
    {choice !== '' && !visible && <button className="cookie-settings" onClick={()=>setVisible(true)}>Cookie settings</button>}
  </>;
}

let deepLinkDone=false;function PublicSite({posts,settings,loading}){const[category,setCategory]=useState('All'),[search,setSearch]=useState(''),[selected,setSelected]=useState(null);useEffect(()=>{if(loading||deepLinkDone)return;const id=new URLSearchParams(location.search).get('post');if(!id)return;deepLinkDone=true;const found=posts.find(x=>String(x.id)===id);if(found)setSelected(found)},[loading,posts]);
const shareSite=async()=>{const shareData={title:'REALDOCS',text:'Discover stories that matter on REALDOCS.',url:window.location.origin};try{if(navigator.share)await navigator.share(shareData);else if(navigator.clipboard){await navigator.clipboard.writeText(shareData.url);alert('Website link copied.')}else{window.prompt('Copy this website link',shareData.url)}}catch(e){if(e?.name!=='AbortError')alert('Could not share the link. Please copy the website address.')}};
const filtered=useMemo(()=>posts.filter(p=>footballCats.some(c=>c.toLowerCase()===(p.category||"").toLowerCase())&&(category==='All'||(p.category||"").toLowerCase()===category.toLowerCase())&&`${p.title||""} ${p.excerpt||""} ${p.category||""}`.toLowerCase().includes(search.toLowerCase())),[posts,category,search]);
const featured=posts.find(p=>p.featured&&footballCats.some(c=>c.toLowerCase()===(p.category||"").toLowerCase()))||posts.find(p=>footballCats.some(c=>c.toLowerCase()===(p.category||"").toLowerCase()));
return <><Header settings={settings}/><section className="hero" id="home" style={{backgroundImage:"linear-gradient(90deg, rgba(11,11,11,.92), rgba(11,11,11,.45)), url('/hero.png')",backgroundSize:'cover',backgroundPosition:'center'}}><div className="hero-backdrop" style={{position:'absolute',inset:0,zIndex:0,backgroundImage:"linear-gradient(90deg, rgba(11,11,11,.92), rgba(11,11,11,.45)), url('/hero.png')",backgroundSize:'cover',backgroundPosition:'center'}}/><div className="hero-content"><p className="eyebrow"><span/>{settings.hero_eyebrow}</p><h1>{(settings.hero_title||defaultSettings.hero_title).split(' ').slice(0,-1).join(' ')}<br/><em>{(settings.hero_title||defaultSettings.hero_title).split(' ').slice(-1)}</em></h1><p className="hero-intro">{settings.hero_description}</p><div className="hero-actions"><a className="gold-button" href="#documentary">Read latest football <ArrowRight size={16}/></a><a className="subtle-button" href="#about">About REALDOCS SPORT</a></div><div className="hero-meta"><span><Film size={15}/> MATCHES</span><span><Trophy size={15}/> FOOTBALL</span><span><Newspaper size={15}/> TRANSFERS</span></div></div><div className="hero-caption"><span className="caption-line"/> EUROPEAN FOOTBALL  MATCHES  TRANSFERS</div></section><main><section className="page-wrap" id="live"><LiveScores/></section><section className="featured-section page-wrap" id="documentary"><Heading eyebrow="EUROPEAN FOOTBALL" title="Latest football" description="Football news, match analysis and transfer updates across Europe's top leagues."/>{featured&&<div className="featured-story"><div className="featured-photo"><img src={featured.image_url} alt=""/><span className="featured-label">EDITOR'S PICK</span></div><div className="featured-details"><p className="eyebrow">{featured.category} · {dateText(featured.created_at)}</p><h3>{featured.title}</h3><p>{featured.excerpt}</p><button className="gold-button" onClick={()=>setSelected(featured)}>{featured.video_url?'Watch featured story':'Read featured story'} {featured.video_url&&<Play size={15} fill="currentColor"/>}</button></div></div>}<div className="catalog-top"><div><p className="eyebrow">The collection</p><h3>More to discover</h3></div><div className="search-box"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search stories..."/></div></div><div className="filter-row">{cats.map(c=><button key={c} className={category===c?'filter active':'filter'} onClick={()=>setCategory(c)}>{c}</button>)}</div>{loading?<div className="loading">Loading stories...</div>:filtered.length?<div className="story-grid">{filtered.map(p=><StoryCard key={p.id} post={p} onOpen={setSelected}/>)}</div>:<div className="empty-state">No stories found. Try another category.</div>}</section><section className="topic-band" id="sports"><div className="page-wrap topic-inner"><div><p className="eyebrow">EUROPEAN FOOTBALL</p><h2>More than the score.<br/><em>Understand the game.</em></h2></div><div className="topic-cards"><a href="#documentary" onClick={()=>setCategory('Premier League')}><Trophy/><span>01 / PREMIER LEAGUE</span><h3>Premier League action and analysis.</h3><ArrowUpRight/></a><a href="#documentary" onClick={()=>setCategory('Champions League')}><Newspaper/><span>02 / CHAMPIONS LEAGUE</span><h3>Champions League news and analysis.</h3><ArrowUpRight/></a><a href="#documentary" onClick={()=>setCategory('Transfers')}><Film/><span>03 / TRANSFERS</span><h3>Transfer news and injury updates.</h3><ArrowUpRight/></a></div></div></section><section className="newsletter page-wrap" id="news"><div><p className="eyebrow">Stay ahead of the game</p><h2>Great football,<br/><em>worth following.</em></h2><p>Follow REALDOCS SPORT for football news, match analysis and transfer updates.</p></div><div className="social-follow">{[['YouTube',Youtube,settings.youtube_url],['Instagram',Instagram,settings.instagram_url],['Facebook',Facebook,settings.facebook_url],['TikTok',null,settings.tiktok_url],['X',null,settings.x_url]].map(([n,I,u])=><a key={n} href={u} target="_blank" rel="noreferrer">{I?<I/>:<strong className="social-letter">{n==='X'?'X':'Tk'}</strong>} {n} <ArrowUpRight/></a>)}</div></section></main><footer id="about"><div className="footer-main page-wrap"><div><Brand settings={settings}/><p>{settings.about_text||settings.tagline}</p></div><div><p className="eyebrow">Explore</p><a href="#documentary">Football news</a><a href="#sports">Sport</a><a href="#news">Transfers & injuries</a></div><div><p className="eyebrow">Connect</p><a href={settings.youtube_url} target="_blank" rel="noreferrer">YouTube <ArrowUpRight size={13}/></a><a href={settings.instagram_url} target="_blank" rel="noreferrer">Instagram <ArrowUpRight size={13}/></a><a href={settings.tiktok_url||'#'} target="_blank" rel="noreferrer">TikTok <ArrowUpRight size={13}/></a><a href={settings.x_url||'#'} target="_blank" rel="noreferrer">X <ArrowUpRight size={13}/></a><a href={`mailto:${settings.contact_email||CONTACT_EMAIL}`}><Mail size={14}/> {settings.contact_email||CONTACT_EMAIL}</a><a href="tel:+250788834961"><Phone size={14}/> {CONTACT_PHONE}</a><a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer"><MessageCircle size={14}/> WhatsApp</a><button className="footer-share" onClick={shareSite}><Share2 size={14}/> Share REALDOCS</button></div></div><div className="footer-bottom page-wrap"><span>© {new Date().getFullYear()} {settings.site_name}. All rights reserved.</span><span><a href="/privacy">Privacy Policy</a> · <a href="/terms">Terms of Service</a> · Made for stories that matter.</span></div></footer><a className="whatsapp-float" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" aria-label="Chat with REALDOCS on WhatsApp"><MessageCircle size={21}/> WhatsApp</a>{selected && <StoryModal post={selected} onClose={()=>setSelected(null)} /> }</>}

function NotFound(){
 return <main className="admin-page"><section className="admin-card" aria-labelledby="not-found-title">
 <p className="eyebrow">REALDOCS · 404</p><h1 id="not-found-title">Page Not Found</h1>
 <p>The page you are looking for does not exist or may have been moved.</p>
 <a className="gold-button" href="/">Back to REALDOCS <ArrowRight size={16}/></a>
 </section></main>
}

function Admin({posts,settings,refresh,saveSettings}){const[session,setSession]=useState(null),[isAdmin,setIsAdmin]=useState(false),[authLoading,setAuthLoading]=useState(true),[recoveryMode,setRecoveryMode]=useState(()=>hasPasswordRecoveryCallback()),[newPassword,setNewPassword]=useState(''),[confirmPassword,setConfirmPassword]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[showPass,setShowPass]=useState(false),[form,setForm]=useState(blank),[editing,setEditing]=useState(null),[tab,setTab]=useState('posts'),[site,setSite]=useState(settings),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[uploading,setUploading]=useState(false),[stats,setStats]=useState({views:0,likes:0,comments:0,commentRows:[]}),[statsLoading,setStatsLoading]=useState(false),[customers,setCustomers]=useState([]),[customersLoading,setCustomersLoading]=useState(false),[followers,setFollowers]=useState([]),[followersLoading,setFollowersLoading]=useState(false),[followerForm,setFollowerForm]=useState({platform:'TikTok',account_name:'',profile_url:'',follower_count:'',notes:''});
useEffect(() => {
  if (!supabase) {
    setAuthLoading(false);
    return;
  }

  let alive = true;

  const verify = async (s) => {
    if (!alive) return;

    setSession(s);

    if (!s?.user) {
      setIsAdmin(false);
      setAuthLoading(false);
      return;
    }
    const { data, error } = await supabase
  .from('admin_users')
  .select('user_id')
  .eq('user_id', s.user.id)
  .maybeSingle();
    if (!alive) return;
    if (error) {
      console.error('REALDOCS ADMIN CHECK ERROR:', error);
      setMessage(`Admin verification error: ${error.message}`);
      setIsAdmin(false);
    } else {
      setIsAdmin(!!data);
    }

    setAuthLoading(false);
  };

  supabase.auth.getSession().then(({ data, error }) => {
    if (error) {
      console.error('Session error:', error);
      if (alive) setAuthLoading(false);
      return;
    }

    verify(data.session);
  });

  const { data: l } = supabase.auth.onAuthStateChange((event, s) => {
    if (event === 'PASSWORD_RECOVERY') {
      setRecoveryMode(true);
      setMessage('Create a new administrator password.');
    }
    queueMicrotask(() => verify(s));
  });
  return () => {
    alive = false;
    l.subscription.unsubscribe();
  };
}, []);
useEffect(() => setSite(settings), [settings]);
useEffect(() => {
  if (!isAdmin || !supabase) return;
  let timer;
  const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
  const resetTimer = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(async () => {
      await supabase.auth.signOut();
      setSession(null);
      setIsAdmin(false);
      setMessage('You were signed out after 10 minutes of inactivity. Please sign in again.');
    }, 10 * 60 * 1000);
  };
  events.forEach(event => window.addEventListener(event, resetTimer, { passive: true }));
  resetTimer();
  return () => {
    window.clearTimeout(timer);
    events.forEach(event => window.removeEventListener(event, resetTimer));
  };
}, [isAdmin]);
const loadStats = async () => {
 if(!supabase)return;setStatsLoading(true);
 const [{count:views},{count:likes},{count:comments},{data:commentRows}]=await Promise.all([
  supabase.from('post_views').select('id',{count:'exact',head:true}),
  supabase.from('post_likes').select('id',{count:'exact',head:true}),
  supabase.from('post_comments').select('id',{count:'exact',head:true}),
  supabase.from('post_comments').select('id,display_name,body,created_at,posts(title)').order('created_at',{ascending:false}).limit(100)
 ]);
 setStats({views:views||0,likes:likes||0,comments:comments||0,commentRows:commentRows||[]});setStatsLoading(false);
};
useEffect(()=>{if(isAdmin&&tab==='stats')loadStats()},[isAdmin,tab]);
const loadCustomers=async()=>{
 if(!supabase)return;setCustomersLoading(true);
 const [{data,error},{data:savedRows,error:savedError}]=await Promise.all([supabase.from('customer_profiles').select('user_id,full_name,email,created_at').order('created_at',{ascending:false}).limit(1000),supabase.from('saved_stories').select('user_id')]);
 if(error)setMessage(`Could not load customers: ${error.message}`);else if(savedError)setMessage(`Customer list loaded, but saved-story totals need the admin database policy: ${savedError.message}`);
 const savedCounts=(savedRows||[]).reduce((acc,row)=>{acc[row.user_id]=(acc[row.user_id]||0)+1;return acc;},{});
 if(!error)setCustomers((data||[]).map(c=>({...c,saved_count:savedCounts[c.user_id]||0})));
 setCustomersLoading(false);
};
const loadFollowers=async()=>{
 if(!supabase)return;setFollowersLoading(true);
 const {data,error}=await supabase.from('social_follower_snapshots').select('*').order('platform').order('captured_at',{ascending:false});
 if(error)setMessage(`Could not load social follower records: ${error.message}`);else setFollowers(data||[]);
 setFollowersLoading(false);
};
useEffect(()=>{if(isAdmin&&tab==='customers')loadCustomers()},[isAdmin,tab]);
useEffect(()=>{if(isAdmin&&tab==='followers')loadFollowers()},[isAdmin,tab]);
const saveFollower=async e=>{
 e.preventDefault();setBusy(true);setMessage('');
 const payload={platform:followerForm.platform,account_name:followerForm.account_name.trim(),profile_url:followerForm.profile_url.trim(),follower_count:Number(followerForm.follower_count),notes:followerForm.notes.trim(),captured_at:new Date().toISOString()};
 if(!payload.account_name||!Number.isFinite(payload.follower_count)||payload.follower_count<0){setMessage('Enter an account name and a valid follower count.');setBusy(false);return;}
 const {error}=await supabase.from('social_follower_snapshots').insert(payload);
 if(error)setMessage(`Could not save follower update: ${error.message}`);else{setFollowerForm({platform:'TikTok',account_name:'',profile_url:'',follower_count:'',notes:''});setMessage('Follower count saved.');await loadFollowers();}
 setBusy(false);
};
const deleteFollower=async id=>{if(!confirm('Delete this follower record?'))return;const{error}=await supabase.from('social_follower_snapshots').delete().eq('id',id);if(error)setMessage(error.message);else loadFollowers();};

const requestPasswordReset=async()=>{
 if(!email.trim()){setMessage('Enter your administrator email first.');return}
 setBusy(true);setMessage('');
 try{
  const {error}=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo:`${window.location.origin}/admin`});
  setMessage(error?`Could not send reset email: ${error.message}`:'If this administrator email exists, Supabase has sent a password-reset link. Check your inbox and spam folder.');
 }catch(err){setMessage('Could not request a password reset. Check your connection and try again.')}
 finally{setBusy(false)}
};
const updateAdminPassword=async e=>{
 e.preventDefault();setMessage('');
 if(!session?.user||!isAdmin){setMessage('Administrator recovery session could not be verified. Request a new reset link.');return}
 if(newPassword.length<8){setMessage('Use at least 8 characters for the new password.');return}
 if(newPassword!==confirmPassword){setMessage('The two passwords do not match.');return}
 setBusy(true);
 try{
  const {error}=await supabase.auth.updateUser({password:newPassword});
  if(error){setMessage(`Could not update password: ${error.message}`);return}
  setRecoveryMode(false);setNewPassword('');setConfirmPassword('');setPassword('');
  await supabase.auth.signOut();
  setMessage('Password updated. Sign in with your new password.');
 }catch(err){setMessage('Could not update the password. Please request a new reset link and try again.')}
 finally{setBusy(false)}
};
const login=async e=>{
e.preventDefault();
if(!email.trim()||!password){setMessage('Enter the administrator email and password.');return}
setBusy(true);setMessage('');
try{
 const{error}=await supabase.auth.signInWithPassword({email:email.trim(),password});
 if(error){
  const raw=(error.message||'').toLowerCase();
  if(raw.includes('invalid login credentials'))setMessage('Incorrect email or password. Check your Supabase Authentication settings and try again.');
  else if(raw.includes('email not confirmed'))setMessage('The administrator email is not confirmed. Confirm it in Supabase Authentication > Users.');
  else if(raw.includes('too many requests'))setMessage('Too many attempts. Please wait before trying again.');
  else setMessage('Sign-in failed. Check your internet connection and Supabase Auth settings, then try again.');
 }else setMessage('Sign-in request received. Verifying administrator access...');
}catch(err){setMessage('A network or Supabase error occurred. Check your connection and try again.')}
finally{setBusy(false)}
};
const savePost=async e=>{e.preventDefault();
setBusy(true);
const payload={...form,content:form.content||'',updated_at:new Date().toISOString()};
const r=editing?await supabase.from('posts').update(payload).eq('id',editing):await supabase.from('posts').insert(payload);
setMessage(r.error?r.error.message:'Story saved successfully.');
if(!r.error){setForm(blank);
setEditing(null);
await refresh()}setBusy(false)};
const remove=async id=>{if(!confirm('Delete this story permanently?'))return;
const{error}=await supabase.from('posts').delete().eq('id',id);
setMessage(error?error.message:'Story deleted.');
if(!error)refresh()};
const upload=async e=>{const file=e.target.files?.[0];
if(!file)return;
if(!file.type.startsWith('image/')){setMessage('Please choose an image file.');e.target.value='';return}
if(file.size>5*1024*1024){setMessage('Image must be 5 MB or smaller.');e.target.value='';return}
setUploading(true);
const ext=(file.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'');
const name=`${crypto.randomUUID()}.${ext}`;
const{error}=await supabase.storage.from('realdocs-media').upload(name,file,{upsert:false});
if(error)setMessage(error.message);
else{const{data}=supabase.storage.from('realdocs-media').getPublicUrl(name);
setForm(f=>({...f,image_url:data.publicUrl}));
setMessage('Image uploaded. Remember to save the story.')}setUploading(false)};
const updateSite=async e=>{e.preventDefault();
setBusy(true);
const{error}=await saveSettings(site);
setMessage(error?error.message:'Website settings saved.');
setBusy(false)};
if(!hasSupabase)return <div className="admin-page"><div className="admin-card"><Brand settings={settings}/><h1>Connect the database</h1><p>Complete the Supabase setup described in README-KINYARWANDA.txt before using the admin login.</p><a className="gold-button" href="/">Back to website</a></div></div>;
if(authLoading)return <div className="admin-page"><div className="admin-card">Checking administrator access...</div></div>;
if(recoveryMode){
 if(!session?.user||!isAdmin)return <div className="admin-page"><div className="admin-card"><Brand settings={settings}/><h1>Admin verification required</h1><p>This recovery session is not linked to the REALDOCS administrator account. Request a new reset link using the administrator email.</p>{message&&<p className="form-message">{message}</p>}<a className="back-link" href="/admin">← Back to Admin login</a></div></div>;
 return <div className="admin-page"><form className="admin-card" onSubmit={updateAdminPassword}><Brand settings={settings}/><p className="eyebrow">REALDOCS · ADMIN SECURITY</p><h1>Create a new password</h1><p>Choose a new password for your administrator account.</p><label>New password<input type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} minLength={8} required autoComplete="new-password"/></label><label>Confirm new password<input type="password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} minLength={8} required autoComplete="new-password"/></label><button className="gold-button" disabled={busy}>{busy?'Updating password...':'Save new password'} <Save size={16}/></button>{message&&<p className="form-message">{message}</p>}</form></div>;
}

if (!session) {
  return (
    <div className="admin-page">
      <form className="admin-card" onSubmit={login}>
        <Brand settings={settings}/>
        <p className="eyebrow">PRIVATE ADMIN ACCESS</p>
        <h1>Welcome back.</h1>
        <p>Sign in with the single administrator account created for REALDOCS.</p>

        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            autoComplete="username"
          />
        </label>

        <label>
          Password
          <div className="password-wrap">
            <input
              type={showPass ? 'text' : 'password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPass(!showPass)}
            >
              {showPass ? <EyeOff/> : <Eye/>}
            </button>
          </div>
        </label>

        <button className="gold-button" disabled={busy}>
          {busy ? 'Signing in...' : 'Sign in to dashboard'}
          <ArrowRight size={16}/>
        </button>

        <button
          type="button"
          className="account-switch"
          disabled={busy}
          onClick={requestPasswordReset}
        >
          Forgot password?
        </button>

        {message && <p className="form-message">{message}</p>}

                <a className="back-link" href="/">
           Return to REALDOCS
        </a>
      </form>
    </div>
  );
}

if (!isAdmin) {
  return (
    <div className="admin-page">
      <div className="admin-card">
        <Brand settings={settings}/>
        <h1>Nta burenganzira ufite</h1>
        <p>Iyi konti ntiyemerewe kwinjira mu mwanya wa admin.</p>
        {message && <p className="form-message">{message}</p>}
        <button className="gold-button" onClick={() => supabase.auth.signOut()}>
          Sign out <LogOut size={16}/>
        </button>
      </div>
    </div>
  );
}

return <div className="admin-page"><div className="admin-shell">
<header className="admin-top"><Brand settings={settings}/><span><LayoutDashboard size={17}/> Admin dashboard</span><button className="outline-button" onClick={()=>supabase.auth.signOut()}><LogOut size={15}/> Sign out</button></header><div className="admin-heading"><div><p className="eyebrow">SINGLE ADMIN CONTROL ROOM</p><h1>Manage REALDOCS</h1><p>Edit your stories and every main website section here.</p></div><span className="admin-count">{posts.length} stories</span></div><div className="admin-tabs"><button className={tab==='posts'?'selected':''} onClick={()=>setTab('posts')}><FileText/> Stories & videos</button><button className={tab==='stats'?'selected':''} onClick={()=>setTab('stats')}><LayoutDashboard/> REALDOCS STUDIO</button><button className={tab==='customers'?'selected':''} onClick={()=>setTab('customers')}><Users/> Customers</button><button className={tab==='followers'?'selected':''} onClick={()=>setTab('followers')}><UsersRound/> Social followers</button><button className={tab==='settings'?'selected':''} onClick={()=>setTab('settings')}><Settings/> Website settings</button></div>{tab==='customers'?<section className="stats-section"><div className="stats-heading"><div><h2>Customer directory</h2><p>People who created an account on REALDOCS.</p></div><button className="outline-button" onClick={loadCustomers}><RefreshCw size={15}/> Refresh</button></div><div className="stats-cards"><div className="stats-card"><Users/><strong>{customers.length}</strong><span>Registered customers</span></div><div className="stats-card"><UserRound/><strong>{customers.filter(c=>c.email).length}</strong><span>Accounts with email</span></div></div>{customersLoading?<p>Loading customer accounts...</p>:<div className="customer-directory">{customers.map(c=><article className="customer-row" key={c.user_id}><div className="customer-avatar"><UserRound/></div><div className="customer-details"><strong>{c.full_name||'REALDOCS Customer'}</strong><span>{c.email||'Email unavailable'}</span><small>Joined {dateText(c.created_at)} · {c.saved_count||0} saved stories</small></div><span className="customer-status">Registered</span></article>)}{!customers.length&&<p>No customer accounts found yet. New registrations will appear here after the customer-account SQL setup has been run.</p>}</div>}</section>:tab==='followers'?<section className="stats-section"><div className="stats-heading"><div><h2>Social media followers</h2><p>Keep a dated record of followers for each REALDOCS social account.</p></div><button className="outline-button" onClick={loadFollowers}><RefreshCw size={15}/> Refresh</button></div><div className="social-follower-grid">{[
{platform:'TikTok',url:site.tiktok_url||'https://www.tiktok.com/@azgodj?_r=1&_t=ZS-9CA8lDYo71A'},
{platform:'Instagram',url:site.instagram_url||'https://www.instagram.com/nzabarankize_jean?gwpx=OGVwajBjdHV4ZGps'},
{platform:'Facebook',url:site.facebook_url||'https://www.facebook.com/share/1AQH3BDYcY/'},
{platform:'X',url:site.x_url||'https://x.com/iwacu_tv49213'},
{platform:'YouTube',url:site.youtube_url||'https://www.youtube.com/@Realdocs12'}
].map(({platform,url})=>{const latest=followers.find(f=>f.platform===platform);return <article className="social-follower-card" key={platform}><span>{platform}</span><strong>{latest?Number(latest.follower_count).toLocaleString():'—'}</strong><small>{latest?`Latest update · ${dateText(latest.captured_at)}`:'No count recorded yet'}</small><a href={url} target="_blank" rel="noreferrer">Open {platform} profile <ExternalLink size={13}/></a></article>})}</div><form className="admin-form follower-form" onSubmit={saveFollower}><h3><TrendingUp/> Record follower count</h3><p>Enter the current number shown on the social platform. REALDOCS cannot fetch private platform analytics automatically without each platform's official API access.</p><div className="settings-grid"><label>Platform<select value={followerForm.platform} onChange={e=>setFollowerForm({...followerForm,platform:e.target.value})}>{['TikTok','Instagram','Facebook','X','YouTube'].map(x=><option key={x}>{x}</option>)}</select></label><label>Account name<input value={followerForm.account_name} onChange={e=>setFollowerForm({...followerForm,account_name:e.target.value})} placeholder="@realdocs" required/></label><label>Follower count<input type="number" min="0" step="1" value={followerForm.follower_count} onChange={e=>setFollowerForm({...followerForm,follower_count:e.target.value})} required/></label><label>Profile URL<input type="url" value={followerForm.profile_url} onChange={e=>setFollowerForm({...followerForm,profile_url:e.target.value})} placeholder="https://..."/></label><label className="wide">Notes<input value={followerForm.notes} onChange={e=>setFollowerForm({...followerForm,notes:e.target.value})} placeholder="Optional note"/></label></div><button className="gold-button" disabled={busy}>{busy?'Saving...':'Save follower update'} <Save size={16}/></button>{message&&<p className="form-message">{message}</p>}</form><div className="stats-comments"><h3>Follower history</h3>{followersLoading?<p>Loading follower records...</p>:followers.map(f=><article className="stats-comment follower-history-row" key={f.id}><strong>{f.platform} · {f.account_name}</strong><span>{Number(f.follower_count).toLocaleString()} followers</span>{f.profile_url&&<a href={f.profile_url} target="_blank" rel="noreferrer">Open profile <ExternalLink size={13}/></a>}{f.notes&&<p>{f.notes}</p>}<small>{dateText(f.captured_at)}</small><button className="danger-text" onClick={()=>deleteFollower(f.id)}>Delete record</button></article>)}{!followersLoading&&!followers.length&&<p>No follower records yet. Add the first count above.</p>}</div></section>:tab==='stats'?<StudioStatistics posts={posts}/>:tab==='posts'?<div className="admin-grid"><form className="admin-form" onSubmit={savePost}><h2>{editing?'Edit story':'Add a new story'}</h2><label>Story title<input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} required/></label><label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{[...cats.filter(c=>c!=='All'),...(form.category&&!cats.some(c=>c.toLowerCase()===form.category.toLowerCase())?[form.category]:[])].map(c=><option key={c}>{c}</option>)}</select></label><label>Description / Short summary<textarea rows="3" value={form.excerpt} onChange={e=>setForm({...form,excerpt:e.target.value})} placeholder="Write a short summary for the homepage..."/></label><label>Full story / Article content<textarea className="full-story-input" rows="12" value={form.content} onChange={e=>setForm({...form,content:e.target.value})} placeholder="Write the complete story here. Use a blank line between paragraphs..." /></label><label>Thumbnail image URL<input value={form.image_url} onChange={e=>setForm({...form,image_url:e.target.value})} placeholder="https://..."/></label><label className="upload-control"><Upload size={16}/>{uploading?'Uploading image...':'Upload image from computer'}<input type="file" accept="image/*" onChange={upload}/></label>{form.image_url&&<img className="image-preview" src={form.image_url} alt="Thumbnail preview"/>}<label>YouTube video URL<input value={form.video_url} onChange={e=>setForm({...form,video_url:e.target.value})} placeholder="https://youtu.be/..."/></label><label className="check-label"><input type="checkbox" checked={form.featured} onChange={e=>setForm({...form,featured:e.target.checked})}/> Feature on homepage</label><button className="gold-button" disabled={busy}>{busy?'Saving...':editing?'Update story':'Publish story'} <Save size={16}/></button>{editing&&<button type="button" className="cancel-button" onClick={()=>{setEditing(null);
setForm(blank)}}>Cancel editing</button>}{message&&<p className="form-message">{message}</p>}</form><div className="admin-list"><h2>All stories</h2>{posts.map(p=><div className="admin-post" key={p.id}><img src={p.image_url} alt=""/><div><strong>{p.title}</strong><span>{p.category}{p.featured?' · Featured':''}</span></div><button onClick={()=>{setEditing(p.id);
setForm({title:p.title,category:p.category,excerpt:p.excerpt||'',content:p.content||'',image_url:p.image_url||'',video_url:p.video_url||'',featured:!!p.featured});
window.scrollTo({top:0,behavior:'smooth'})}} aria-label="Edit"><Pencil size={16}/></button><button onClick={()=>remove(p.id)} aria-label="Delete"><Trash2 size={16}/></button></div>)}</div></div>:<form className="settings-form" onSubmit={updateSite}><h2><Globe/> General website content</h2><div className="settings-grid"><label>Website name<input value={site.site_name||''} onChange={e=>setSite({...site,site_name:e.target.value})}/></label><label>Logo text<input value={site.logo_text||''} onChange={e=>setSite({...site,logo_text:e.target.value})}/></label><label>Hero small heading<input value={site.hero_eyebrow||''} onChange={e=>setSite({...site,hero_eyebrow:e.target.value})}/></label><label>Homepage main title<input value={site.hero_title||''} onChange={e=>setSite({...site,hero_title:e.target.value})}/></label><label className="wide">Homepage description<textarea rows="3" value={site.hero_description||''} onChange={e=>setSite({...site,hero_description:e.target.value})}/></label><label className="wide">About REALDOCS SPORT<textarea rows="3" value={site.about_text||''} onChange={e=>setSite({...site,about_text:e.target.value})}/></label><label>YouTube URL<input value={site.youtube_url||''} onChange={e=>setSite({...site,youtube_url:e.target.value})}/></label><label>Instagram URL<input value={site.instagram_url||''} onChange={e=>setSite({...site,instagram_url:e.target.value})}/></label><label>Facebook URL<input value={site.facebook_url||''} onChange={e=>setSite({...site,facebook_url:e.target.value})}/></label><label>TikTok URL<input value={site.tiktok_url||''} onChange={e=>setSite({...site,tiktok_url:e.target.value})}/></label><label>X (Twitter) URL<input value={site.x_url||''} onChange={e=>setSite({...site,x_url:e.target.value})}/></label><label>Contact email<input type="email" value={site.contact_email||''} onChange={e=>setSite({...site,contact_email:e.target.value})}/></label></div><button className="gold-button" disabled={busy}>{busy?'Saving...':'Save all website settings'} <Save size={16}/></button>{message&&<p className="form-message">{message}</p>}</form>}</div></div>}

function CustomerAccount({posts,settings}){
 const [session,setSession]=useState(null),[loading,setLoading]=useState(true),[mode,setMode]=useState('signup');
 const [name,setName]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[saved,setSaved]=useState([]);
 useEffect(()=>{if(!supabase){setLoading(false);return}supabase.auth.getSession().then(({data})=>{setSession(data.session);setLoading(false)});const{data}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s));return()=>data.subscription.unsubscribe()},[]);
 const loadSaved=async(user)=>{if(!user||!supabase)return;const{data,error}=await supabase.from('saved_stories').select('post_id,posts(*)').eq('user_id',user.id).order('created_at',{ascending:false});if(!error)setSaved((data||[]).map(x=>x.posts).filter(Boolean));};
 useEffect(()=>{if(session?.user)loadSaved(session.user);else setSaved([])},[session]);
 const submit=async e=>{e.preventDefault();if(!supabase)return;setBusy(true);setMessage('');let result;
  if(mode==='signup')result=await supabase.auth.signUp({email:email.trim(),password,options:{data:{full_name:name.trim()}}});
  else result=await supabase.auth.signInWithPassword({email:email.trim(),password});
  if(result.error)setMessage(result.error.message);
  else if(mode==='signup'&&!result.data.session)setMessage('Your account has been created. Check your email to verify your account, then sign in.');
  else {setSession(result.data.session);setMessage(mode==='signup'?'Your account has been created successfully.':'You are now signed in.');}
  setBusy(false);
 };
 const saveStory=async post=>{const{error}=await supabase.from('saved_stories').upsert({user_id:session.user.id,post_id:post.id},{onConflict:'user_id,post_id'});if(error)setMessage(error.message);else{setSaved(old=>old.some(x=>x.id===post.id)?old:[post,...old]);setMessage('Story saved successfully.')}};
 const removeSaved=async id=>{const{error}=await supabase.from('saved_stories').delete().eq('user_id',session.user.id).eq('post_id',id);if(!error)setSaved(old=>old.filter(x=>x.id!==id));else setMessage(error.message)};
 if(loading)return <div className="admin-page"><div className="admin-card">Checking your account...</div></div>;
 return <main className="admin-page customer-page"><section className="admin-card customer-card"><Brand settings={settings}/><p className="eyebrow">REALDOCS · CUSTOMER ACCOUNT</p>
 {session? <><h1>Welcome{session.user.user_metadata?.full_name?' '+session.user.user_metadata.full_name:''}!</h1><p>Your REALDOCS account. Save stories here and read them later.</p><div className="customer-email">{session.user.email}</div><h2><Bookmark size={19}/> Saved stories ({saved.length})</h2><div className="saved-list">{saved.map(post=><article className="saved-story" key={post.id}>{post.image_url&&<img src={post.image_url} alt=""/>}<div><strong>{post.title}</strong><p>{post.category}</p><a href="/" onClick={()=>{}}>Back to homepage to explore stories</a></div><button type="button" onClick={()=>removeSaved(post.id)}>Remove</button></article>)}{!saved.length&&<p>You have no saved stories yet. Explore the homepage and save stories you want to read later.</p>}</div><button className="gold-button" onClick={()=>supabase.auth.signOut()}>Sign out <LogOut size={16}/></button></>:<><h1>{mode==='signup'?'Create your account':'Sign in to your account'}</h1><p>Create a REALDOCS account to save your favorite stories and access them anytime.</p><form className="customer-form" onSubmit={submit}>{mode==='signup'&&<label>Full name<input value={name} onChange={e=>setName(e.target.value)} required autoComplete="name"/></label>}<label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email"/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} autoComplete={mode==='signup'?'new-password':'current-password'}/></label><button className="gold-button" disabled={busy}>{busy?'Please wait...':mode==='signup'?'Create Account':'Login'} <ArrowRight size={16}/></button></form><button className="account-switch" onClick={()=>{setMode(mode==='signup'?'login':'signup');setMessage('')}}>{mode==='signup'?'Already have an account? Sign in':"Don't have an account? Create one"}</button></>}
 {message&&<p className="form-message">{message}</p>}<a className="back-link" href="/">← Back to REALDOCS</a></section></main>
}

export default function App(){const[posts,setPosts]=useState(demoPosts),[settings,setSettings]=useState(defaultSettings),[loading,setLoading]=useState(hasSupabase);
const refresh=async()=>{if(!supabase){setLoading(false);return}
const[{data:p,error:pe},{data:s,error:se}]=await Promise.all([supabase.from('posts').select('*').order('created_at',{ascending:false}),supabase.from('site_settings').select('key,value')]);
if(!pe&&p)setPosts(p);
if(!se&&s?.length)setSettings({...defaultSettings,...Object.fromEntries(s.map(x=>[x.key,x.value]))});
setLoading(false)};
const saveSettings=async values=>{const rows=Object.entries(values).map(([key,value])=>({key,value:String(value??'')}));
const{error}=await supabase.from('site_settings').upsert(rows,{onConflict:'key'});
if(!error)setSettings(values);
return{error}};
useEffect(()=>{refresh()},[]);
if(privacyPath())return <><LegalPage type="privacy" settings={settings}/><AnalyticsConsent/></>;
if(termsPath())return <><LegalPage type="terms" settings={settings}/><AnalyticsConsent/></>;
if(location.pathname==='/account')return <CustomerAccount posts={posts} settings={settings}/>;
if(adminPath()||hasPasswordRecoveryCallback())return <Admin posts={posts} settings={settings} refresh={refresh} saveSettings={saveSettings}/>;
if(location.pathname!=='/')return <NotFound/>;
return <><PublicSite posts={posts} settings={settings} loading={loading}/><AnalyticsConsent/></>}



