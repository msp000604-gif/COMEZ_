// Campus and store positions are approximate. Directions use the named destination.
const locations = [
 ['Komida','Stadscampus','Koningstraat 8, Antwerpen',51.2227,4.4105],
 ['Komida','Campus Groenenborger','Komida Campus Groenenborger, Antwerpen',51.1787,4.4191],
 ['Komida','Campus Middelheim','Komida Campus Middelheim, Antwerpen',51.1849,4.4185],
 ['Komida','Campus Drie Eiken','Komida Campus Drie Eiken, Wilrijk',51.1618,4.3951],
 ['Komida','Antwerp Maritime Academy','Antwerp Maritime Academy, Noordkasteel Oost 6, Antwerpen',51.242,4.398],
 ['Albert Heijn','Groenplaats','Albert Heijn Groenplaats 43, Antwerpen',51.219,4.4014],
 ['Albert Heijn','Hessenplein','Albert Heijn Hessenplein 25, Antwerpen',51.2265,4.4113],
 ['Albert Heijn','Karel Oomsstraat','Albert Heijn Karel Oomsstraat 47 K, Antwerpen',51.1924,4.4095]
];
export const partnerLogos = `<div class="partner-lockup"><img src="komida-transparent.png" width="260" height="80" alt="Komida"><span aria-hidden="true">×</span><img src="albert-heijn.svg" alt="Albert Heijn"></div>`;
export const routeCard = `<section class="card route-card">${partnerLogos}<h2>Find your way in Antwerp</h2><p>Choose a cooking kit or ready-to-heat meal at Albert Heijn, or dine in or take away at KOMIDA.</p><label>Where would you like to go?<select name="partner"><option value="">Both providers</option><option>Komida</option><option>Albert Heijn</option></select></label><button type="button" class="secondary nearby">Find the nearest location</button><p class="note result" role="status">Compare these locations by straight-line distance or choose one below.</p><label>Location<select name="destination"></select></label><a class="button directions" target="_blank" rel="noopener noreferrer">Open walking directions</a></section>`;
export function setupRoutes(){
 for(const card of document.querySelectorAll('.route-card')){
  const select=card.querySelector('[name=destination]'), partner=card.querySelector('[name=partner]');
  const link=card.querySelector('.directions'), result=card.querySelector('.result');
  const button=card.querySelector('.nearby');
  let selection=0;
  function updateLink(){
    const place=locations[Number(select.value)];
    link.href='https://www.google.com/maps/dir/?'+new URLSearchParams({api:'1',destination:place[2],travelmode:'walking'});
  }
  function populate(){
    select.replaceChildren();
    locations.forEach(([brand,name],i)=>{
      if(!partner.value || brand===partner.value)select.add(new Option(brand+' · '+name,String(i)));
    });
    updateLink();
  }
  function manual(){selection++;result.textContent='Open walking directions to your selected location.';updateLink();}
  partner.onchange=()=>{populate();manual()};select.onchange=manual;populate();
  button.onclick=()=>{
    if(!navigator.geolocation){result.textContent='Choose a location below.';return;}
    const current=++selection;
    result.textContent='Finding your location…';
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(current!==selection)return;
      const distance=i=>Math.hypot((locations[i][3]-coords.latitude)*111,(locations[i][4]-coords.longitude)*111*Math.cos(coords.latitude*Math.PI/180));
      const nearest=[...select.options].sort((a,b)=>distance(a.value)-distance(b.value))[0];
      select.value=nearest.value;updateLink();
      result.textContent='Closest in this list: '+nearest.text+' (about '+distance(nearest.value).toLocaleString('en-GB',{maximumFractionDigits:1})+' km in a straight line).';
    },()=>{if(current===selection)result.textContent='Location unavailable. Choose a location below.'},{timeout:10000,maximumAge:60000});
  };
 }
}
