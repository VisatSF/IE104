import fs from 'node:fs';
import {formatMapPlaces} from '../../frontend/src/utils/mapHelper.js';
import {rankMapPlaces} from '../../frontend/src/utils/mapRanking.js';
const data=JSON.parse(fs.readFileSync(new URL('../../Reviews.Review_Final_fixed.json',import.meta.url),'utf8'));
const places=formatMapPlaces(data);
const reference=places.find(p=>p.name.toLowerCase().includes('kochi'));
if(!reference) throw Error('Reference restaurant not found');
const location={longitude:reference.location.coordinates[0],latitude:reference.location.coordinates[1]};
for(const query of ['coffee gần đây','quán thủ đức','kochi coffee','trà sữa gần đây']) {
 const start=performance.now();
 const result=rankMapPlaces(places,query,30,location);
 console.log(JSON.stringify({query,reference:reference.name,total:places.length,ms:+(performance.now()-start).toFixed(2),count:result.length,top:result.slice(0,5).map(p=>({name:p.name,distanceKm:+p.distanceKm.toFixed(3)}))}));
}
