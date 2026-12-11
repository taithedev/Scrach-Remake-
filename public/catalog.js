(function(root){
 const groups={
 Length:{mm:.001,cm:.01,dm:.1,m:1,km:1000,in:.0254,ft:.3048,yd:.9144,mi:1609.344,nmi:1852,um:1e-6,nm:1e-9},
 Mass:{ug:1e-9,mg:1e-6,g:.001,kg:1,tonne:1000,oz:.028349523125,lb:.45359237,stone:6.35029318,grain:.00006479891,short_ton:907.18474,long_ton:1016.046908,carat:.0002},
 Time:{ns:1e-9,us:1e-6,ms:.001,s:1,min:60,h:3600,day:86400,week:604800,fortnight:1209600,julian_year:31557600},
 Data:{bit:1,byte:8,KB:8000,MB:8e6,GB:8e9,TB:8e12,KiB:8192,MiB:8388608,GiB:8589934592,TiB:8796093022208,kbit:1000,Mbit:1e6},
 Area:{mm2:1e-6,cm2:1e-4,m2:1,km2:1e6,in2:.00064516,ft2:.09290304,yd2:.83612736,mi2:2589988.110336,acre:4046.8564224,hectare:10000,um2:1e-12,nm2:1e-18},
 Volume:{mL:1e-6,L:.001,m3:1,cm3:1e-6,mm3:1e-9,ft3:.028316846592,in3:.000016387064,US_gal:.003785411784,US_qt:.000946352946,US_pt:.000473176473,US_cup:.0002365882365,US_floz:.0000295735295625,UK_gal:.00454609,UK_pt:.00056826125},
 Speed:{m_s:1,km_h:1/3.6,mi_h:.44704,knot:1852/3600,ft_s:.3048,ft_min:.00508,cm_s:.01,mm_s:.001,m_min:1/60,km_s:1000},
 Pressure:{Pa:1,kPa:1000,MPa:1e6,bar:1e5,mbar:100,atm:101325,psi:6894.757293168,torr:101325/760,hPa:100,mmHg:133.322387415},
 Energy:{J:1,kJ:1000,MJ:1e6,GJ:1e9,Wh:3600,kWh:3600000,cal:4.184,kcal:4184,eV:1.602176634e-19,BTU:1055.05585262},
 Angle:{rad:1,deg:Math.PI/180,grad:Math.PI/200,turn:Math.PI*2,arcmin:Math.PI/10800,arcsec:Math.PI/648000,mrad:.001,urad:1e-6},
 Frequency:{Hz:1,kHz:1e3,MHz:1e6,GHz:1e9,THz:1e12,mHz:.001,rpm:1/60,bpm:1/60},
 Power:{W:1,mW:.001,kW:1000,MW:1e6,GW:1e9,hp:745.699871582,metric_hp:735.49875,BTU_h:1055.05585262/3600}
 }
 const units=[]
 for(const [group,values] of Object.entries(groups))for(const [from,a] of Object.entries(values))for(const [to,b] of Object.entries(values))if(from!==to)units.push({id:'convert_'+group+'_'+from+'_to_'+to,group,from,to,label:from+' → '+to,factor:a/b})
 const colors={Events:45,Motion:215,Looks:285,Control:35,Math:125,Text:160,Variables:20,Sound:300,Pen:165}
 const blocks=[]
 function make(type,group,label,args=[],output=false,hat=false){const def={type,message0:label,colour:colors[group],args0:args,tooltip:label.replace(/%\d+/g,'')};if(output)def.output=null;else{if(!hat)def.previousStatement=null;def.nextStatement=null}blocks.push({type,group,label:def.tooltip,def})}
 const input=(name)=>({type:'input_value',name})
 const field=(name,text)=>({type:'field_input',name,text})
 const statement=name=>({type:'input_statement',name})
 make('flag','Events','when green flag clicked',[],false,true)
 make('key','Events','when key %1 pressed',[field('KEY','space')],false,true)
 make('move','Motion','move %1 steps',[input('N')])
 make('turn','Motion','turn %1 degrees',[input('N')])
 make('goto','Motion','go to x %1 y %2',[input('X'),input('Y')])
 make('setx','Motion','set x %1',[input('N')]);make('sety','Motion','set y %1',[input('N')])
 make('changex','Motion','change x by %1',[input('N')]);make('changey','Motion','change y by %1',[input('N')])
 make('direction','Motion','point in direction %1',[input('N')]);make('bounce','Motion','bounce on edge')
 make('xpos','Motion','x position',[],true);make('ypos','Motion','y position',[],true)
 make('say','Looks','say %1',[input('N')]);make('show','Looks','show');make('hide','Looks','hide')
 make('size','Looks','set size %1',[input('N')]);make('color','Looks','set color %1',[input('N')])
 make('selectsprite','Looks','select sprite %1',[input('N')])
 make('wait','Control','wait %1 seconds',[input('N')])
 make('repeat','Control','repeat %1 times %2',[input('N'),statement('DO')])
 make('forever','Control','forever %1',[statement('DO')])
 make('if','Control','if %1 then %2',[input('N'),statement('DO')])
 make('ifelse','Control','if %1 then %2 else %3',[input('N'),statement('DO'),statement('ELSE')])
 make('stop','Control','stop script')
 make('num','Math','%1',[{type:'field_number',name:'VALUE',value:10}],true)
 make('text','Text','%1',[field('VALUE','hello')],true)
 for(const [id,label] of Object.entries({add:'+',sub:'−',mul:'×',div:'÷',mod:'mod',pow:'power',lt:'<',gt:'>',eq:'=',and:'and',or:'or',join:'join',random:'random between'}))make(id,id==='join'?'Text':'Math','%1 '+label+' %2',[input('A'),input('B')],true)
 for(const [id,label] of Object.entries({abs:'absolute',sqrt:'square root',round:'round',floor:'floor',ceil:'ceil',sin:'sin degrees',cos:'cos degrees',not:'not',length:'length of',upper:'uppercase',lower:'lowercase'}))make(id,['length','upper','lower'].includes(id)?'Text':'Math',label+' %1',[input('N')],true)
 make('setvar','Variables','set variable %1 to %2',[field('VAR','score'),input('N')])
 make('changevar','Variables','change variable %1 by %2',[field('VAR','score'),input('N')])
 make('getvar','Variables','variable %1',[field('VAR','score')],true)
 make('penDown','Pen','pen down');make('penUp','Pen','pen up');make('clearPen','Pen','erase drawings');make('penColor','Pen','pen color %1',[input('N')])
 make('tone','Sound','play tone %1 Hz for %2 seconds',[input('A'),input('B')])
 const catalog={units,blocks,groups,colors}
 if(typeof module!=='undefined')module.exports=catalog;else root.ScratchCatalog=catalog
})(globalThis)
