'use strict';
const form=document.querySelector('#callback');
form.addEventListener('submit',e=>{
 e.preventDefault();
 const f=new FormData(form), p=document.querySelector('#callback-status');
 const phone=String(f.get('tel')||'').trim();
 if(phone.replace(/\D/g,'').length<7){p.textContent='Укажите номер телефона с кодом.';form.elements.tel.focus();return}
 const body=['Здравствуйте! Прошу рассчитать изделие.','','Имя: '+String(f.get('name')||'').trim(),'Телефон: '+phone,'','Описание: '+String(f.get('comment')||'').trim()].join('\r\n');
 p.textContent='Открывается почтовое приложение. Проверьте черновик перед отправкой.';
 location.href='mailto:dom-zhestyanshchika@mail.ru?subject='+encodeURIComponent('Запрос расчёта · Дом жестянщика')+'&body='+encodeURIComponent(body);
});
