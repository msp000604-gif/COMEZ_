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
export const partnerLogos = `<div class="partner-lockup"><img src="komida.png" alt="Komida"><span aria-hidden="true">×</span><img src="albert-heijn.svg" alt="Albert Heijn"></div>`;
export const routeCard = `<section class="card route-card">${partnerLogos}<h2>Vind je route in Antwerpen.</h2><p>In deze demo kies je bij Albert Heijn een kookpakket of opwarmmaaltijd. Bij Komida kies je afhalen of ter plaatse eten.</p><label>Waar wil je heen?<select name="partner"><option value="">Beide aanbieders</option><option>Komida</option><option>Albert Heijn</option></select></label><button type="button" class="secondary nearby">Zoek dichtstbijzijnde vestiging</button><p class="note result" role="status">Vergelijk de vestigingen in deze lijst op afstand in vogelvlucht, of kies er zelf een.</p><label>Vestiging<select name="destination"></select></label><a class="button directions" target="_blank" rel="noopener noreferrer">Open wandelroute</a></section>`;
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
  function manual(){selection++;result.textContent='Open de wandelroute naar je gekozen vestiging.';updateLink();}
  partner.onchange=()=>{populate();manual()};select.onchange=manual;populate();
  button.onclick=()=>{
    if(!navigator.geolocation){result.textContent='Kies hieronder zelf een vestiging.';return;}
    const current=++selection;
    result.textContent='Je locatie wordt bepaald…';
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(current!==selection)return;
      const distance=i=>Math.hypot((locations[i][3]-coords.latitude)*111,(locations[i][4]-coords.longitude)*111*Math.cos(coords.latitude*Math.PI/180));
      const nearest=[...select.options].sort((a,b)=>distance(a.value)-distance(b.value))[0];
      select.value=nearest.value;updateLink();
      result.textContent='Dichtstbij in deze lijst: '+nearest.text+' (ongeveer '+distance(nearest.value).toLocaleString('nl-BE',{maximumFractionDigits:1})+' km in vogelvlucht).';
    },()=>{if(current===selection)result.textContent='Je locatie is niet beschikbaar. Kies hieronder zelf een vestiging.'},{timeout:10000,maximumAge:60000});
  };
 }
}
