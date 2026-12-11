const test=require('node:test')
const assert=require('node:assert/strict')
const {units,blocks}=require('../public/catalog.js')
test('at least 1000 distinct executable conversion blocks',()=>{assert.ok(units.length>=1000);assert.equal(new Set(units.map(x=>x.id)).size,units.length);for(const u of units){assert.ok(Number.isFinite(u.factor)&&u.factor>0);const inv=units.find(x=>x.group===u.group&&x.from===u.to&&x.to===u.from);assert.ok(Math.abs(u.factor*inv.factor-1)<1e-10)}})
test('known conversions',()=>{assert.equal(units.find(x=>x.id==='convert_Length_km_to_m').factor,1000);assert.equal(units.find(x=>x.id==='convert_Data_KiB_to_byte').factor,1024)})
test('unique core block types',()=>assert.equal(new Set(blocks.map(b=>b.type)).size,blocks.length))

test('V2 unique block catalog and advanced reporters',()=>{const ids=[...units.map(x=>x.id),...blocks.map(x=>x.type)];assert.ok(ids.length>=2000);assert.equal(new Set(ids).size,ids.length);const {extra}=require('../public/catalog.js');assert.equal(extra.pro_clamp.fn(15,0,10),10);assert.equal(extra.pro_lerp.fn(0,100,.25),25);assert.equal(extra.pro_gcd.fn(18,12),6)})

test('V3 catalog exactly 5000 unique entries and reporter examples',()=>{const {units,blocks,extra,presets}=require('../public/catalog.js');const ids=[...units.map(x=>x.id),...blocks.map(x=>x.type)];assert.equal(ids.length,5000);assert.equal(new Set(ids).size,5000);assert.equal(extra.geo_rect.fn(8,5),40);assert.equal(extra.rgb_color.fn(255,0,0),'#ff0000');assert.equal(extra.logic_xor.fn(true,false),true);assert.ok(presets.every(x=>typeof extra[x].fn==='function'))})
