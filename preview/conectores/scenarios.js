const picker=document.querySelector('#test'),feed=document.querySelector('#feed');
let view,official;
const q1=demo.edition.quarters[0];
const team=(key,slot=0)=>document.querySelector('.pa-'+key+' [data-slot="'+slot+'"]');
function loadCase() {
  view?.destroy();
  const scenario=picker.value;
  official=scenario==='mixed'?{q1:q1[0]}:{};
  view=mountPlayoffAxis(document.querySelector('#axis'),{...demo,results:official});
  const pick=(key,slot=0,pin=false)=>team(key,slot).dispatchEvent(new MouseEvent('click',{bubbles:true,shiftKey:pin}));
  const project=()=>document.querySelector('.pa-tools button').click();
  if(scenario==='empty')return;
  if(scenario==='project')return project();
  if(scenario==='mixed'){pick('q2');pick('q3',0,true);project();return;}
  pick('q1');pick('q3');
  if(scenario==='partial')return;
  pick('q2');pick('q4');
  if(scenario==='quarters')return;
  pick('s1',Number(['ex2','bottom'].includes(scenario)));
  if(scenario==='one')return;
  pick('s2',Number(['ex1','bottom','full'].includes(scenario)));
  if(scenario==='full'){pick('final');pick('bronze',1);}
}
picker.onchange=loadCase;
document.querySelector('#restart').onclick=loadCase;
feed.onclick=()=>{
  official={q1:official.q1===q1[1]?q1[0]:q1[1]};
  view.update({results:official});
};
loadCase();
