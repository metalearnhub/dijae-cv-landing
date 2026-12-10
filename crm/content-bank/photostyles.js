/* Photo creative layouts for the content bank (Dijae, Dec 10 2026).
   Four designs that keep the same title (artTitle), subtitle (artSub), pillar label and DIJAE DADULA branding.
   Each returns a 1080x1350 canvas. Depends on loadImg() and wrapLines() from the page. */
(function(){
  var W=1080,H=1350,G="#3fbfa6",G2="#4fd1b5";
  var NAMES={e:"Spotlight",f:"Split",g:"Frame",h:"Circle"};
  function ls(x,v){if("letterSpacing" in x)x.letterSpacing=v;}
  function cover(x,im,dx,dy,dw,dh,fy){var s=Math.max(dw/im.width,dh/im.height),w=im.width*s,h=im.height*s;x.drawImage(im,dx+(dw-w)/2,dy+(dh-h)*(fy==null?.35:fy),w,h);}
  function bg(x){var g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,"#0a0b0c");g.addColorStop(1,"#1f2224");x.fillStyle=g;x.fillRect(0,0,W,H);}
  function fitTitle(x,text,maxW,maxLines,start,min){var size=start,lines;do{x.font="900 "+size+"px Inter, Arial, sans-serif";lines=wrapLines(x,text,maxW);size-=2;}while((lines.length>maxLines||lines.some(function(l){return x.measureText(l).width>maxW;}))&&size>min);return{lines:lines,size:size+2};}
  function title(x,p,left,top,maxW,maxLines,start){ls(x,"-1.5px");var t=fitTitle(x,p.artTitle||p.title,maxW,maxLines,start,40);x.fillStyle="#fff";t.lines.forEach(function(l,k){x.fillText(l,left,top+k*(t.size*1.08));});ls(x,"0px");return top+(t.lines.length-1)*(t.size*1.08);}
  function sub(x,p,left,top,maxW,color){if(!p.artSub)return top;x.font="600 30px Inter, Arial, sans-serif";x.fillStyle=color||"#c9cdd1";var lines=wrapLines(x,p.artSub,maxW).slice(0,3);lines.forEach(function(l,k){x.fillText(l,left,top+k*42);});return top+(lines.length-1)*42;}
  function kicker(x,p,left,top,color){x.font="900 24px Inter, Arial, sans-serif";ls(x,"4px");x.fillStyle=color||G2;x.fillText(p.pillar.toUpperCase(),left,top);ls(x,"0px");}
  function chip(x,p,left,top){x.font="900 22px Inter, Arial, sans-serif";ls(x,"4px");var t=p.pillar.toUpperCase(),w=x.measureText(t).width+44;x.fillStyle=G;rr(x,left,top,w,50,25);x.fill();x.fillStyle="#0a0b0c";x.fillText(t,left+22,top+34);ls(x,"0px");}
  function rr(x,a,b,w,h,r){x.beginPath();if(x.roundRect)x.roundRect(a,b,w,h,r);else x.rect(a,b,w,h);}
  function brand(x,left,top,fill){x.font="900 22px Inter, Arial, sans-serif";ls(x,"4px");var w=x.measureText("DIJAE DADULA").width+40;if(fill){x.fillStyle="#fff";rr(x,left,top,w,48,24);x.fill();x.fillStyle="#0a0b0c";}else{x.strokeStyle="rgba(255,255,255,.92)";x.lineWidth=3;rr(x,left,top,w,48,24);x.stroke();x.fillStyle="#fff";}x.fillText("DIJAE DADULA",left+20,top+32);ls(x,"0px");return w;}
  function tone(x){x.filter="grayscale(.35) contrast(1.05) brightness(.82)";}

  var L={
    /* e. Spotlight: full-bleed photo, dark fade from the bottom, green bar beside the title. */
    e:function(x,im,p){cover(x,im,0,0,W,H,.25);x.filter="none";
      var g=x.createLinearGradient(0,380,0,H);g.addColorStop(0,"rgba(10,11,12,0)");g.addColorStop(.45,"rgba(10,11,12,.82)");g.addColorStop(1,"rgba(10,11,12,.97)");x.fillStyle=g;x.fillRect(0,380,W,H-380);
      var t=x.createLinearGradient(0,0,0,220);t.addColorStop(0,"rgba(10,11,12,.6)");t.addColorStop(1,"rgba(10,11,12,0)");x.fillStyle=t;x.fillRect(0,0,W,220);
      chip(x,p,80,72);
      var y=title(x,p,112,880,860,3,76);x.fillStyle=G;x.fillRect(80,880-62,10,y-880+82);
      sub(x,p,112,y+70,860);brand(x,80,1262);},
    /* f. Split: photo on top, solid dark panel below with a green divider. */
    f:function(x,im,p){bg(x);tone(x);cover(x,im,0,0,W,760,.3);x.filter="none";
      x.fillStyle="#111314";x.fillRect(0,760,W,H-760);x.fillStyle=G;x.fillRect(0,752,W,10);
      kicker(x,p,80,850);var y=title(x,p,80,950,920,3,78);sub(x,p,80,y+70,920);
      x.font="900 22px Inter, Arial, sans-serif";ls(x,"4px");var w=x.measureText("DIJAE DADULA").width+40;ls(x,"0px");brand(x,W-80-w,1262);},
    /* g. Frame: big title on top, photo in a rounded frame with a green offset outline. */
    g:function(x,im,p){bg(x);kicker(x,p,80,110);var y=title(x,p,80,205,920,3,80);var s=sub(x,p,80,y+64,920);
      var top=Math.max(s+60,560),fx=200,fw=800,fh=H-top-150;x.strokeStyle=G;x.lineWidth=6;rr(x,fx+22,top+22,fw,fh,28);x.stroke();
      x.save();rr(x,fx,top,fw,fh,28);x.clip();tone(x);cover(x,im,fx,top,fw,fh,.3);x.filter="none";x.restore();
      brand(x,80,1262);},
    /* h. Circle: photo in a large circle with a green ring, title anchored at the bottom. */
    h:function(x,im,p){bg(x);var cx=650,cy=470,r=340;x.strokeStyle=G;x.lineWidth=10;x.beginPath();x.arc(cx,cy,r+22,0,Math.PI*2);x.stroke();
      x.fillStyle="rgba(63,191,166,.10)";x.beginPath();x.arc(cx,cy,r+60,0,Math.PI*2);x.fill();
      x.save();x.beginPath();x.arc(cx,cy,r,0,Math.PI*2);x.clip();tone(x);cover(x,im,cx-r,cy-r,2*r,2*r,.3);x.filter="none";x.restore();
      kicker(x,p,80,110);var y=title(x,p,80,935,920,3,66);sub(x,p,80,y+62,920);brand(x,80,1262,true);}
  };
  var cache={};
  window.PHOTO_STYLES=NAMES;
  window.composePhoto=function(p,v){var k=p.id+"_"+v;if(cache[k])return cache[k];
    cache[k]=Promise.all([loadImg(p.photo),document.fonts?document.fonts.load("900 64px Inter").catch(function(){}):null]).then(function(r){var c=document.createElement("canvas");c.width=W;c.height=H;var x=c.getContext("2d");L[v](x,r[0],p);return c;});
    cache[k].catch(function(){delete cache[k];});return cache[k];};
})();
