// Playtest notes remain on the device. Only the player can choose to share them.
export function notes(summary,back){
 const $=id=>document.getElementById(id)
 const info=$('info')
 $('eyebrow').textContent='TOMMY’S BARNYARD ROYALE  •  v3.1'
 $('heading').textContent='PLAYTEST NOTES'
 info.innerHTML='<p id="resultText"></p><label for="review">What should we keep or change next?</label><textarea id="review" maxlength="420" rows="4" placeholder="My favourite bit was…"></textarea><small id="copyStatus" role="status">Copy your notes and send them in a private message.</small>'
 $('resultText').textContent=summary
 const input=$('review'),copy=$('primary')
 copy.textContent='COPY NOTES'
 copy.onclick=async()=>{
  const text=['Tommy’s Barnyard Royale v3.1',summary,input.value.trim()].filter(Boolean).join('\n')
  try {
   await navigator.clipboard.writeText(text)
   $('copyStatus').textContent='Copied! Paste the notes into your message.'
   copy.textContent='COPIED!'
  }catch{
   let field=$('fallbackCopy')
   if(!field){
    field=document.createElement('textarea')
    field.id='fallbackCopy';field.readOnly=true;field.rows=3
    field.setAttribute('aria-label','Notes to copy')
    info.append(field)
   }
   field.value=text;field.focus();field.select()
   $('copyStatus').textContent='Select and copy the text below.'
  }
 }
 input.oninput=()=>{copy.textContent='COPY NOTES';$('copyStatus').textContent='Copy your notes and send them in a private message.';$('fallbackCopy')?.remove()}
 $('secondary').textContent='BACK'
 $('secondary').onclick=back
}
