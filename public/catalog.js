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
 Object.assign(groups,{
 Force:{N:1,kN:1e3,MN:1e6,mN:.001,uN:1e-6,dyn:1e-5,lbf:4.4482216152605,kgf:9.80665,gf:.00980665,pdl:.138254954376},
 Acceleration:{m_s2:1,cm_s2:.01,mm_s2:.001,km_s2:1000,ft_s2:.3048,in_s2:.0254,standard_g:9.80665,Gal:.01,mGal:1e-5,km_h_s:1/3.6},
 Density:{kg_m3:1,g_cm3:1000,g_mL:1000,g_L:1,kg_L:1000,mg_mL:1,lb_ft3:.45359237/.028316846592,lb_in3:.45359237/.000016387064,oz_in3:.028349523125/.000016387064,slug_ft3:14.5939029372/.028316846592},
 Flow:{m3_s:1,m3_min:1/60,m3_h:1/3600,L_s:.001,L_min:.001/60,L_h:.001/3600,mL_s:1e-6,mL_min:1e-6/60,ft3_min:.028316846592/60,US_gal_min:.003785411784/60},
 Current:{pA:1e-12,nA:1e-9,uA:1e-6,mA:.001,cA:.01,dA:.1,A:1,daA:10,kA:1000,MA:1e6},
 Voltage:{pV:1e-12,nV:1e-9,uV:1e-6,mV:.001,cV:.01,dV:.1,V:1,daV:10,kV:1000,MV:1e6},
 Resistance:{pOhm:1e-12,nOhm:1e-9,uOhm:1e-6,mOhm:.001,cOhm:.01,dOhm:.1,Ohm:1,daOhm:10,hOhm:100,kOhm:1000,MOhm:1e6,GOhm:1e9}
 })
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
 Object.assign(colors,{Sensors:195,Lists:15,Advanced:245})
 const extra=Object.create(null)
 function reporter(type,group,label,args,fn){make(type,group,label,args.map(input),true);extra[type]={args,fn}}
 const num=x=>Number.isFinite(Number(x))?Number(x):0
 const str=x=>String(x??'').slice(0,10000)
 for(const [id,[label,fn]] of Object.entries({min:['min',Math.min],max:['max',Math.max],hypot:['hypotenuse',Math.hypot],atan2:['atan2',(a,b)=>Math.atan2(a,b)*180/Math.PI],bitAnd:['bitwise AND',(a,b)=>a&b],bitOr:['bitwise OR',(a,b)=>a|b],bitXor:['bitwise XOR',(a,b)=>a^b],shiftLeft:['shift left',(a,b)=>a<<b],shiftRight:['shift right',(a,b)=>a>>b],gcd:['greatest common divisor',(a,b)=>{a=Math.abs(Math.trunc(a));b=Math.abs(Math.trunc(b));while(b){const t=b;b=a%b;a=t}return a}],percent:['percent of',(a,b)=>a*b/100],distance:['distance',(a,b)=>Math.abs(a-b)],logBase:['log base',(a,b)=>a>0&&b>0&&b!==1?Math.log(a)/Math.log(b):0]}))reporter('pro_'+id,'Advanced',label+' %1 %2',['A','B'],(a,b)=>num(fn(num(a),num(b))))
 for(const [id,[label,fn]] of Object.entries({tan:['tan degrees',a=>Math.tan(a*Math.PI/180)],ln:['natural log',a=>a>0?Math.log(a):0],log10:['log10',a=>a>0?Math.log10(a):0],exp:['exponential',Math.exp],sign:['sign',Math.sign],trunc:['truncate',Math.trunc],cbrt:['cube root',Math.cbrt],neg:['negate',a=>-a],bitNot:['bitwise NOT',a=>~a],square:['square',a=>a*a],cube:['cube',a=>a*a*a],degrees:['radians to degrees',a=>a*180/Math.PI],radians:['degrees to radians',a=>a*Math.PI/180]}))reporter('pro_'+id,'Advanced',label+' %1',['N'],a=>num(fn(num(a))))
 reporter('pro_clamp','Advanced','clamp %1 between %2 and %3',['N','A','B'],(v,a,b)=>Math.max(Math.min(num(a),num(b)),Math.min(Math.max(num(a),num(b)),num(v))))
 reporter('pro_lerp','Advanced','lerp %1 to %2 by %3',['A','B','N'],(a,b,t)=>num(a)+(num(b)-num(a))*num(t))
 reporter('pro_map','Advanced','map %1 from %2 – %3 to %4 – %5',['N','A','B','C','D'],(v,a,b,c,d)=>num(a)===num(b)?0:num(c)+(num(v)-num(a))*(num(d)-num(c))/(num(b)-num(a)))
 for(const [id,[label,fn]] of Object.entries({trim:['trim',a=>str(a).trim()],reverse:['reverse text',a=>Array.from(str(a)).reverse().join('')],words:['word count',a=>str(a).trim()?str(a).trim().split(/\s+/).length:0],hex:['number to hex',a=>Math.trunc(num(a)).toString(16)],binary:['number to binary',a=>Math.trunc(num(a)).toString(2)]}))reporter('pro_'+id,'Text',label+' %1',['N'],fn)
 for(const [id,[label,fn]] of Object.entries({contains:['contains',(a,b)=>str(a).includes(str(b))],starts:['starts with',(a,b)=>str(a).startsWith(str(b))],ends:['ends with',(a,b)=>str(a).endsWith(str(b))],index:['index of',(a,b)=>str(a).indexOf(str(b))+1],char:['letter at',(a,b)=>str(a)[Math.trunc(num(b))-1]||'']}))reporter('pro_'+id,'Text','%1 '+label+' %2',['A','B'],fn)
 reporter('pro_replace','Text','replace %2 in %1 with %3',['A','B','C'],(a,b,c)=>str(a).replace(str(b),str(c)))
 make('mouse_x','Sensors','mouse x',[],true);make('mouse_y','Sensors','mouse y',[],true);make('mouse_down','Sensors','mouse down?',[],true);make('key_down','Sensors','key %1 down?',[field('KEY','space')],true);make('timer_value','Sensors','timer seconds',[],true);make('reset_timer','Sensors','reset timer')
 make('list_add','Lists','add %1 to list %2',[input('N'),field('LIST','items')]);make('list_clear','Lists','clear list %1',[field('LIST','items')]);make('list_remove','Lists','delete item %1 from %2',[input('N'),field('LIST','items')]);make('list_get','Lists','item %1 of %2',[input('N'),field('LIST','items')],true);make('list_length','Lists','length of list %1',[field('LIST','items')],true)
 make('clone_sprite','Looks','clone selected sprite');make('delete_sprite','Looks','delete selected sprite');make('change_size','Looks','change size by %1',[input('N')]);make('direction_value','Motion','direction',[],true);make('sprite_size','Looks','size',[],true)
 make('broadcast_msg','Events','broadcast %1',[field('MSG','message')]);make('receive_msg','Events','when I receive %1',[field('MSG','message')],false,true)
 make('repeat_until','Control','repeat until %1 %2',[input('N'),statement('DO')])
 const catalog={units,blocks,groups,colors,extra}
 if(typeof module!=='undefined')module.exports=catalog;else root.ScratchCatalog=catalog
})(globalThis)
