// Units are half a domino. Each bend links the outside halves of two rows.
// Reserve clearance for crosswise doubles on either side of the connector.
function snake(chain,columns){
  let x=0,y=0,direction=1;
  const boxes=[];
  for(let i=0;i<chain.length;i++){
    const tile=chain[i],double=tile[0]===tile[1];
    const bend=(i+1)%(columns+1)===0;
    const vertical=bend!==double;
    const w=vertical?1:2,h=vertical?2:1;
    if(bend){
      const prev=boxes.at(-1);
      const next=chain[i+1];
      x=prev.x+direction*(prev.w-1)/2;
      y+=(prev.h+h)/2+.12;
      boxes.push({x,y,w,h,tile});
      y+=(h+(next && next[0]===next[1]?2:1))/2+.12;
      direction*=-1;
      x-=direction*.5;
    }else{
      boxes.push({x:x+direction*w/2,y,w,h,tile:direction>0?tile:tile[1]+tile[0]});
      x+=direction*(w+.1);
    }
  }
  return boxes;
}

export function layout(chain,width,height){
  if(!chain.length) return [];
  let best=0,result=[];
  for(let cols=2;cols<=Math.min(10,chain.length+1);cols++){
    const boxes=snake(chain,cols);
    const left=Math.min(...boxes.map(b=>b.x-b.w/2)),right=Math.max(...boxes.map(b=>b.x+b.w/2));
    const top=Math.min(...boxes.map(b=>b.y-b.h/2)),bottom=Math.max(...boxes.map(b=>b.y+b.h/2));
    const unit=Math.min(46,(width-8)/(right-left),(height-8)/(bottom-top));
    if(unit<best) continue;
    best=unit;
    result=boxes.map(b=>({...b,w:b.w*unit,h:b.h*unit,
      x:width/2+(b.x-(left+right)/2)*unit,y:height/2+(b.y-(top+bottom)/2)*unit}));
  }
  return result;
}
