import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {School} from '../dist/school.js';
import {campHub} from '../dist/camp-hub.js';
const school=School.foundCompany({name:'Ильва <Рельма>',role:'murmillo',origin:'pit'});
const fighter=school.state.roster[0];
school.state.event=null;
fighter.hp=1;
const render=zone=>campHub({school,fighter,portrait:()=>'<canvas></canvas>',zone});
const html=render('forge');
assert.match(html,/Лагерь компании/);
assert.match(html,/Ильва &lt;Рельма&gt;/);
assert.match(html,/data-camp-heal=/);
assert.match(html,/data-extra="workshop"/);
assert.match(html,/data-world-action="camp" data-id="repair"/);
for(const zone of ['hq','clinic','barracks','forge','training','stock','contracts','ritual','road']){
 assert.match(html,new RegExp('data-camp-zone="'+zone+'"'));
 assert.match(render(zone),new RegExp('data-camp-zone="'+zone+'" aria-pressed="true"'));
}
assert.match(render('ritual'),/data-do="folmer-build"/);
assert.match(render('road'),/data-do="settlement-map"/);
assert.match(render('stock'),/data-camp-go="items"/);
const manifest=JSON.parse(readFileSync(new URL('../dist/assets/camp-ui/manifest.json',import.meta.url),'utf8'));
for(const name of manifest.files)assert.ok(existsSync(new URL('../dist/assets/camp-ui/'+name,import.meta.url)),name);
console.log('Camp hub: nine zones, live injury and actions, escaping and generated asset manifest passed.');

// The Company roster opens the hero; other roster pickers keep their selection-only behaviour.
const {companyView,rosterPicker}=await import('../dist/company-ui.js');
const navSchool=School.foundCompany({name:'Проверка',role:'murmillo',origin:'pit'});
const navFighter=navSchool.state.roster[0];
const pickerArgs={school:navSchool,selected:navFighter.id,portrait:()=>'<canvas></canvas>'};
assert.match(companyView(pickerArgs),/data-select="[^"]+" data-open-hero/);
assert.doesNotMatch(rosterPicker(pickerArgs),/data-open-hero/);
const indexText=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
const footerText=indexText.split('<footer')[1].split('</footer>')[0];
assert.doesNotMatch(footerText,/data-view="(?:gear|skills)"/);
assert.match(footerText,/data-view="company"/);
console.log('Company navigation: portrait opens hero, selection-only pickers unchanged, no duplicate tabs.');

assert.doesNotMatch(footerText,/sections-toggle|secondary-sections|data-view="contracts"/);
assert.match(footerText,/<button id="day" aria-label="Следующий день"/);
assert.equal((footerText.match(/<button /g)||[]).length,5);
assert.match(html,/data-do="contracts"/);
const campaignScript=readFileSync(new URL('../dist/sample.js',import.meta.url),'utf8');
assert.doesNotMatch(campaignScript,/sectionsToggle|secondarySections|showSections\(/);
assert.match(campaignScript,/school\.nextDay\(\)/);
assert.match(campaignScript,/closest\('#road-event'\)/);
console.log('Campaign footer: five actions, direct next day, contracts remain in camp, road event accessible.');
