window.members={
  show(){
    const labels={de:["Nicht in dieser Vorschau verfügbar","Teamzugang und Live-Meldungen sind in dieser Vorschau deaktiviert."],ru:["Нет в этом превью","Доступ для сотрудников и живые уведомления здесь отключены."],en:["Unavailable in this preview","Staff access and live updates are disabled in this preview."]};
    const [short,detail]=labels[document.documentElement.lang]||labels.de;
    for(const node of document.querySelectorAll('[data-meter]')) node.textContent=short;
    const note=document.querySelector('#member,#poolNews');if(note)note.textContent=detail;
    const push=document.querySelector('#pushToggle');if(push)push.hidden=true;
  },checkPush(){}
};
