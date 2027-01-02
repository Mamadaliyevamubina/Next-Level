// Checks of the calculator. Run: node tools/check-calculator.mjs
import { calculate, show, engineering, asFraction, calculatorAllowed } from '../client/src/lib/calculator.js';
const K=['sinh⁻¹(','cosh⁻¹(','tanh⁻¹(','sin⁻¹(','cos⁻¹(','tan⁻¹(','sinh(','cosh(','tanh(','sin(','cos(','tan(','logₐ(','log(','ln(','Abs(','√(','∛(','×10^','ˣ√','⁻¹','Ans','Ran#'];
const keys=(t)=>{const r=[];while(t){const k=K.find(k=>t.startsWith(k))||[...t][0];r.push(k);t=t.slice(k.length)}return r};
let bad=0,n=0;const is=(t,want,u='deg',v={})=>{n++;let got;try{got=show(calculate(keys(t),u,v))}catch(e){got=e.message}if(got!==want){bad++;console.log('FAIL',t,got,'want',want)}};
is('1+2×3','7');is('(1+2)×3','9');is('−2²','−4');is('(−2)²','4');is('2^3^2','512');is('2^−3','0.125');is('1÷2π','0.1591549431');is('2π','6.283185307');is('0.1+0.2','0.3');is('0.3−0.1−0.2','0');
is('sin(30)','0.5');is('sin(180)','0');is('cos(60)','0.5');is('cos(90)','0');is('tan(45)','1');is('tan(90)','Math error');is('tan(60)','1.732050808');is('sin(−30)','−0.5');is('sin(390)','0.5');
is('sin(π⁄6)','0.5','rad');is('cos(π)','−1','rad');is('sin(100)','1','grad');is('sin⁻¹(0.5)','30');is('tan⁻¹(1)','0.7853981634','rad');is('cos⁻¹(2)','Math error');is('sin⁻¹(1)','100','grad');
is('sinh(1)','1.175201194');is('cosh⁻¹(1)','0');is('tanh(0.5)','0.4621171573');is('log(1000)','3');is('ln(e)','1');is('logₐ(2,8)','3');is('logₐ(1,8)','Math error');is('log(0)','Math error');is('10^−3','0.001');is('e^2','7.389056099');
is('√(2)','1.414213562');is('√(−1)','Math error');is('∛(−27)','−3');is('3ˣ√8','2');is('4ˣ√−16','Math error');is('(−8)^(1⁄3)','−2');is('4⁻¹','0.25');is('0⁻¹','Math error');is('5!','120');is('69!','1.711224524×10⁹⁸');is('70!','Math error');is('2.5!','Math error');
is('10C3','120');is('10P3','720');is('3C5','Math error');is('50%','0.5');is('200×15%','30');is('6.02×10^23','6.02×10²³');is('6÷2×10^3','0.003');is('1.6×10^−19×2','3.2×10⁻¹⁹');is('3×10^8^2','9×10¹⁶');
is('1⁄2+1⁄3','0.8333333333');is('2⁄0','Math error');is('1÷0','Math error');is('0^0','Math error');is('2+','Syntax error');is('×2','Syntax error');is('1.2.3','Syntax error');is('.','Syntax error');is('()','Syntax error');is('2)','Syntax error');is('2(3+4','14');is('5−−3','8');is('2×−3','−6');is('3sin(30)','1.5');is('(2)(3)','6');is('sin(30)²','0.25');
is('Ans+1','6','deg',{Ans:5});is('2M','14','deg',{M:7});is('Abs(−3)','3');is('9999999999+1','1×10¹⁰');is('1÷3','0.3333333333');is('2÷3','0.6666666667');is('1÷1000000000','0.000000001');is('123456789×1000','1.23456789×10¹¹');is('100','100');is('0.5','0.5');is('10^99×10','Math error');
is('0.5×1200×15²','135000');is('√(3²+4²)','5');is('9.81×(2.5)²÷2','30.65625');is('ln(2)÷5730','0.0001209680943');is('−log(1.8×10^−5)','4.744727495');is('8.31×298÷101000','0.02451861386');
const eq=(a,b)=>{n++;if(a!==b){bad++;console.log('FAIL',a,'want',b)}};
eq(engineering(12300),'12.3×10³');eq(engineering(0.00047),'470×10⁻⁶');eq(engineering(999.9999999999),'1×10³');eq(asFraction(0.75),'3⁄4');eq(asFraction(-1.2),'−6⁄5');eq(asFraction(1/3),'1⁄3');eq(asFraction(Math.PI),null);eq(asFraction(Math.SQRT2),null);eq(asFraction(5),null);eq(asFraction(calculate(keys('1⁄7+2⁄9'))),'23⁄63');
eq(['9702/22/M/J/23','0620','9708/12','9609/11'].every(calculatorAllowed),true);eq(['0478/12','9618/31','','0580/22/M/J/25'].some(calculatorAllowed),false);
// many random sums against JavaScript itself
for(let i=0;i<20000;i++){const r=(a)=>(Math.random()*a).toFixed(Math.floor(Math.random()*4));const a=r(900),b=r(90),c=(+r(9)+.5).toFixed(1),o=['+','−','×','÷'],p=o[i%4],q=o[(i>>2)%4];const js=eval(`${a}${p}${b}${q}${c}`.replaceAll('−','-').replaceAll('×','*').replaceAll('÷','/'));let g;try{g=calculate([...`${a}${p}${b}${q}${c}`])}catch{g=NaN}if(!Number.isFinite(js)){if(!Number.isNaN(g))bad++}else if(Math.abs(g-js)>1e-11*Math.max(1,Math.abs(js),+a)){bad++;console.log('FAIL',a,p,b,q,c,g,js)}}
console.log(n,'checks and 20000 random sums,',bad,'wrong');process.exit(bad?1:0);
