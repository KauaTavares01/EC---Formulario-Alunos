// ==============================
// Config e helpers de persistência
// ==============================
const LS_KEY = 'devtech.alunos';
const PREF_KEY = 'devtech.alunos.prefs';


const salvarLS = (data) => localStorage.setItem(LS_KEY, JSON.stringify(data));
const carregarLS = () => JSON.parse(localStorage.getItem(LS_KEY) || '[]');
const salvarPrefs = (prefs) => localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
const carregarPrefs = () => JSON.parse(localStorage.getItem(PREF_KEY) || '{}');


// Estado
/** @typedef {{id:string,nome:string,idade:number,curso:string,notaFinal:number}} Aluno */
/** @type {Aluno[]} */
let alunos = carregarLS();
let prefs = { busca:'', ordenar:'nome-asc', ...carregarPrefs() };
let editId = null;
// DOM
const $ = (sel) => document.querySelector(sel);
const form = $('#form-aluno');
const idField = $('#aluno-id');
const tbody = $('#tbody');
const total = $('#total');
const aprovados = $('#aprovados');
const toast = $('#toast');
const inpNome = $('#nome');
const inpIdade = $('#idade');
const selCurso = $('#curso');
const inpNota = $('#nota');
const btnCancelar = $('#btn-cancelar');
const btnZerar = $('#btn-zerar');
const busca = $('#busca');
const ordenar = $('#ordenar');


// Classe Aluno (API mínima)
class AlunoClass {
constructor(nome, idade, curso, notaFinal, id = crypto.randomUUID()){
this.id = id;
this.nome = nome.trim();
this.idade = Number(idade);
this.curso = curso;
this.notaFinal = Number(notaFinal);
}
isAprovado(){ return this.notaFinal >= 6; }
}
// Utils
function toastMsg(msg){
toast.textContent = msg;
toast.show();
setTimeout(()=>toast.close(), 1600);
}


function validar(){
const nome = inpNome.value.trim();
const idade = Number(inpIdade.value);
const curso = selCurso.value;
const nota = Number(inpNota.value);
if(!nome) throw new Error('Informe o nome.');
if(Number.isNaN(idade) || idade < 0) throw new Error('Idade inválida.');
if(!curso) throw new Error('Selecione um curso.');
if(Number.isNaN(nota) || nota < 0 || nota > 10) throw new Error('Nota deve estar entre 0 e 10.');
return {nome, idade, curso, notaFinal: nota};
}
function resetForm(){
form.reset();
editId = null;
idField.value = '';
$('#btn-salvar').textContent = 'Cadastrar';
btnCancelar.hidden = true;
}


function salvarEstado(){
salvarLS(alunos);
salvarPrefs({ busca: busca.value, ordenar: ordenar.value });
}


// Filtro + ordenação
function getFiltradosOrdenados(){
const q = (busca.value || '').toLowerCase();
let list = alunos.filter(a => (
a.nome.toLowerCase().includes(q) || a.curso.toLowerCase().includes(q)
));
const [campo, dir] = (ordenar.value || 'nome-asc').split('-');
list.sort((a,b)=>{
let va, vb;
switch(campo){
case 'nome': va=a.nome; vb=b.nome; break;
case 'nota': va=a.notaFinal; vb=b.notaFinal; break;
case 'idade': va=a.idade; vb=b.idade; break;
default: va=a.nome; vb=b.nome;
}
if(va < vb) return dir==='asc' ? -1 : 1;
if(va > vb) return dir==='asc' ? 1 : -1;
return 0;
});
return list;
}


// Render
function render(){
const list = getFiltradosOrdenados();
tbody.innerHTML = '';
list.forEach((a, i)=>{
const tr = document.createElement('tr');
tr.innerHTML = `
<td>${i+1}</td>
<td>${a.nome}</td>
<td>${a.idade}</td>
<td>${a.curso}</td>
<td>${a.notaFinal.toFixed(2)}</td>
<td>${a.notaFinal>=7 ? '✅' : '❌'}</td>
<td>
<div class="actions-col">
<button data-act="edit" data-id="${a.id}">Editar</button>
<button data-act="del" data-id="${a.id}" class="danger">Excluir</button>
</div>
</td>`;
tbody.appendChild(tr);
});
// Resumo
total.textContent = alunos.length;
aprovados.textContent = alunos.filter(a=>a.notaFinal>=7).length;


// Relatórios
renderRelatorios();


// Persistir preferências
salvarPrefs({ busca: busca.value, ordenar: ordenar.value });
}


function renderRelatorios(){
const aprov = alunos.filter(a=>a.notaFinal>=7);
const ulAprov = $('#lista-aprovados');
ulAprov.innerHTML = '';
aprov.forEach(a=>{
const li=document.createElement('li');
li.textContent = `${a.nome} — ${a.curso} — Nota: ${a.notaFinal}`;
ulAprov.appendChild(li);
});


const somaNotas = alunos.reduce((acc,a)=>acc+a.notaFinal,0);
const somaIdades = alunos.reduce((acc,a)=>acc+a.idade,0);
$('#media-notas').textContent = alunos.length? (somaNotas/alunos.length).toFixed(2) : '—';
$('#media-idades').textContent = alunos.length? (somaIdades/alunos.length).toFixed(2) : '—';


const nomes = alunos.map(a=>a.nome).sort((x,y)=>x.localeCompare(y));
const olNomes = $('#nomes-ordenados');
olNomes.innerHTML = '';
nomes.forEach(n=>{ const li=document.createElement('li'); li.textContent=n; olNomes.appendChild(li); });

const porCurso = alunos.reduce((acc,a)=>{acc[a.curso]=(acc[a.curso]||0)+1; return acc;},{});
const ulCursos = $('#quantidade-por-curso');
ulCursos.innerHTML = '';
Object.entries(porCurso).forEach(([curso,qtd])=>{
const li=document.createElement('li');
li.textContent = `${curso}: ${qtd}`;
ulCursos.appendChild(li);
});
}


// Eventos
form.addEventListener('submit', (e)=>{
e.preventDefault();
try{
const data = validar();
if(editId){
// Update
alunos = alunos.map(a => a.id===editId ? new AlunoClass(data.nome, data.idade, data.curso, data.notaFinal, editId) : a);
toastMsg('Aluno atualizado.');
} else {
// Create
const novo = new AlunoClass(data.nome, data.idade, data.curso, data.notaFinal);
alunos.push(novo);
toastMsg('Aluno cadastrado.');
}
salvarEstado();
render();
resetForm();
} catch(err){
alert(err.message);
}
});


btnCancelar.addEventListener('click', ()=> resetForm());


tbody.addEventListener('click', (e)=>{
const btn = e.target.closest('button');
if(!btn) return;
const act = btn.dataset.act;
const id = btn.dataset.id;
const aluno = alunos.find(a=>a.id===id);
if(!aluno) return;
if(act==='edit'){
editId = aluno.id;
$('#btn-salvar').textContent = 'Salvar alterações';
btnCancelar.hidden = false;
idField.value = aluno.id;
inpNome.value = aluno.nome;
inpIdade.value = aluno.idade;
selCurso.value = aluno.curso;
inpNota.value = aluno.notaFinal;
inpNome.focus();
}
if(act==='del'){
if(confirm('Excluir este aluno?')){
alunos = alunos.filter(a=>a.id!==id);
salvarEstado();
render();
toastMsg('Aluno excluído.');
if(editId===id) resetForm();
}
}
});


busca.addEventListener('input', ()=>{ render(); });
ordenar.addEventListener('change', ()=>{ render(); });


btnZerar.addEventListener('click', ()=>{
if(confirm('Tem certeza que deseja apagar todos os dados salvos no navegador?')){
alunos = [];
salvarEstado();
render();
resetForm();
toastMsg('Banco zerado.');
}
});


// Inicialização
window.addEventListener('DOMContentLoaded', ()=>{
// Carregar prefs
busca.value = prefs.busca || '';
ordenar.value = prefs.ordenar || 'nome-asc';
render();
});