const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const window={Animator:class {constructor(c){this.character=c;this.scaleMultiplier=1;this.frame={bitmap:{width:80,height:130},pivot:[40,130],alphaBounds:[5,5,70,120]};}has(id,form){return !!this.character.forms?.[form];}play(){}draw(){}}};
vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../dist/src/combat-hud.js'),'utf8'),{window});
const nodes=new Map();
const doc={getElementById(id){if(!nodes.has(id)){const classes=new Set();nodes.set(id,{textContent:'',width:72,height:72,style:{setProperty(k,v){this[k]=v;}},attributes:{},hidden:false,classList:{toggle(k,v){v?classes.add(k):classes.delete(k);},contains(k){return classes.has(k);}},setAttribute(k,v){this.attributes[k]=v;},getContext(){return {clearRect(){}};}});}return nodes.get(id);}};
const sounds=[],hud=new window.CombatHUD(doc,e=>sounds.push(e)),$=id=>doc.getElementById(id);
function fighter(id,form){const ability={energy:0,maxEnergy:100,transform:null,snapshot(){return this;}};return {hp:5000,config:{maxHealth:5000},combo:{expires:1},body:{character:{id,name:id,abilities:{ultimate:{form,name:'Ultimate'}},forms:form?{[form]:{}}:{}}},ability};}
const arena={fighters:[fighter('luffy','gear-second'),fighter('nick-slayer',null)],round:1,time:0,stateTime:0,matchState:'FIGHTING'};
const [p1,p2]=arena.fighters;
function update(n=1,settings={}){for(let i=0;i<n;i++)hud.update(arena,.1,settings);}
update();assert.equal($('hp-text-1').textContent,'5000 / 5000');
p1.ability.energy=47;update();assert.equal($('energy-segment-1-3').style.backgroundSize,'100% 100%');assert(Math.abs(parseFloat($('energy-segment-1-4').style.backgroundSize)-70)<1e-8);assert.equal($('energy-segment-1-5').style.backgroundSize,'0% 100%');
p1.ability.energy=100;update(15);assert.equal(sounds.length,1);assert.equal($('ready-ultimate-1').textContent,'AWAKENING READY!');
p2.hp=930;hud.event({kind:'hit',attacker:0,defender:1,damage:4070,actualDamage:4070,attackKey:'light',combo:1},arena);update();
assert.equal($('hp-fill-2').style.width,'18.6%');assert.equal($('hp-trail-2').style.width,'100%');assert($('hp-2').classList.contains('low'));assert($('hp-2').classList.contains('impact'));
p2.hp=900;hud.event({kind:'hit',attacker:0,defender:1,damage:400,actualDamage:30,attackKey:'heavy',combo:2},arena);update();
assert.equal($('combo-count-1').textContent,'2 HIT');assert.equal($('combo-damage-1').textContent,'4100 DMG');update(20);assert($('combo-1').hidden);assert.equal($('hp-trail-2').style.width,'18%');
p2.ability.energy=100;update();assert.equal(sounds.length,2);
for(let i=0;i<2;i++){hud.event({kind:'ability',slot:'ultimate',player:i,name:'Ultimate'},arena);arena.fighters[i].ability.energy=0;arena.fighters[i].ability.transform={duration:10,remaining:10};}update();
assert($('awakening-announcements').classList.contains('simultaneous'));assert.equal($('portrait-1').attributes['data-form'],'gear-second');assert.equal($('portrait-2').attributes['data-form'],'original-awakened');
p1.ability.transform.remaining=5.1;update(15);assert.equal($('energy-text-1').textContent,'AWAKENING 5.1s');assert(Math.abs(parseFloat($('energy-segment-1-5').style.backgroundSize)-10)<1e-8);assert($('awakening-announcements').hidden);
p1.ability.transform=null;p1.ability.energy=100;update(3);assert.equal(sounds.length,3);assert.equal($('portrait-1').attributes['data-form'],'normal');
p2.hp=0;hud.event({kind:'block',attacker:0,defender:1,actualDamage:900,damage:1000,attackKey:'special'},arena);update(1,{reducedFlash:true,reducedMotion:true});assert.equal($('hp-trail-2').style.width,'0%');assert(!$('hp-2').classList.contains('impact'));
arena.matchState='RESULTS';arena.time=65.9;update();assert.equal($('report-dealt-1').textContent,'5000');assert.equal($('report-received-2').textContent,'5000');assert.equal($('report-specials-1').textContent,'0');assert.equal($('report-highest-1').textContent,'2');assert.equal($('report-ultimates-2').textContent,'1');assert.equal($('report-duration').textContent,'01:05');
arena.round=2;arena.matchState='INTRO';p1.hp=p2.hp=5000;update();assert.equal(hud.snapshot().players[0].stats.dealt,0);assert.equal(hud.snapshot().readySounds,0);
console.log('PASS Combat HUD: partial/full energy, once-per-charge, HP trail and rapid damage, low HP, actual combo totals, countdown, portrait forms, concurrent announcements, report, reduced effects, reset');
