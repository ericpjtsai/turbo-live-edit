# Version 2: builds script-right.html (script panel on the right of the player) from index.html.
#   python3 tools/fork_v2.py && python3 tools/fork_v3.py      (run both after every change to index.html)
import os
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src=os.path.join(root,'index.html'); dst=os.path.join(root,'script-right.html')
s=open(src).read()
def rep(a,b):
    global s
    assert s.count(a)==1,a; s=s.replace(a,b)

css = """/* ── Variant: script panel on the right of the player (wide screens) ── */
@media (min-width:901px){
  .p-scroll:has(> #paneVideo:not([hidden])){overflow:hidden;padding-top:16px;padding-bottom:20px;}
  #paneVideo:not([hidden]){flex:1 1 0;align-self:stretch;min-height:0;max-width:none;display:grid;grid-template-columns:minmax(0,1fr) clamp(280px,32%,420px);grid-template-rows:auto auto minmax(0,1fr);column-gap:24px;row-gap:0;}
  #paneVideo .v7-sticky{grid-column:1;grid-row:1;padding:0;}
  /* 16:9 player: as wide as its column, but never taller than the screen allows */
  #paneVideo .v7-sticky .vp{width:max(320px, min(100%, calc((100dvh - 250px) * 16 / 9)));height:auto;aspect-ratio:16/9;margin:0 auto;}
  #paneVideo .v7-scenes{grid-column:1;grid-row:2;position:static;margin-top:0;padding:8px 0 0;}
  #paneVideo .v7-sticky::before,#paneVideo .v7-scenes::before{display:none;}
  /* thumbnails at full size in a scrolling row, with an always-visible scrollbar below */
  #paneVideo .vthumbs{overflow-x:scroll;gap:10px;padding:2px 2px 12px;scroll-snap-type:none;}
  #paneVideo .vthumb{flex:none;width:136px;}
  #paneVideo .vt-dur{display:block;right:4px;bottom:4px;font-size:var(--font-size-caption);line-height:var(--line-height-caption);padding:0 4px;}
  #paneVideo .vt-num{left:4px;top:4px;font-size:var(--font-size-caption);line-height:var(--line-height-caption);padding:0 4px;}
  #paneVideo .vt-editbtn{right:4px;bottom:4px;width:28px;height:28px;}
  #paneVideo .vt-editbtn svg{width:14px;height:14px;}
  /* script column: full height, scrolls on its own */
  #paneVideo #vCard{grid-column:2;grid-row:1 / span 3;min-height:0;margin:0;display:flex;flex-direction:column;overflow:hidden;}
  #paneVideo #vCard .v10-script-head{position:static;flex:none;padding:0 0 8px;}
  #paneVideo #vCard .v10-script-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:0 4px 8px 0;scrollbar-width:thin;}
  #paneVideo #vCard .v10-text p{font-size:var(--font-size-para);line-height:var(--line-height-para);}
  #paneVideo #vCard .v10-row{padding:12px 48px 12px 16px;}
}
</style></head>"""
s=s.replace("</style></head>", css)

# Script scrolling: in this layout the list scrolls inside its own column, never the page
rep("""  const syncScriptRow = () => {
    const v=V(), list=$('#v10ScriptList'); if(!v||!list)return;
    const row=list.querySelector(`.v10-row[data-sc="${v.sel}"]`); if(!row)return;""",
"""  const sideScript = () => { const l=$('#v10ScriptList'); return !!l && getComputedStyle(l).overflowY==='auto' && l.scrollHeight>l.clientHeight+1; };
  const syncScriptRow = () => {
    const v=V(), list=$('#v10ScriptList'); if(!v||!list)return;
    const row=list.querySelector(`.v10-row[data-sc="${v.sel}"]`); if(!row)return;
    if (sideScript()) {
      const a=row.getBoundingClientRect(), b=list.getBoundingClientRect();
      if (a.top < b.top+8 || a.bottom > b.bottom-8) list.scrollTo({ top: list.scrollTop + (a.top-b.top) - Math.max(8,(b.height-a.height)/2), behavior:'smooth' });
      return;
    }""")
# Selecting a scene (thumbnail, timeline) brings its script into view in the side panel; the page itself never moves
rep("    if (!still && (seek || v.scriptSync!==false || scroll)) syncScriptRow();",
    "    if (!still && (seek || v.scriptSync!==false || scroll)) syncScriptRow(); else if (still && sideScript()) syncScriptRow();")
open(dst,'w').write(s); print('ok')
