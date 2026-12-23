import {createRoot} from 'react-dom/client';
import Dashboard from './app/page';
import Dusan from './app/dusan/page';
import './app/globals.css';
const nav=document.querySelector('#sitebar')!;
if(location.search.includes('display')) nav.remove();
for(const [name,page] of Object.entries({'티어표':'tiers.html','스폰일지':'spawn-diary.html','전적검색':'index.html','스코어보드':'scoreboard.html','빙고판 열기':'bingo-board.html','킬 내기':'kill-bet.html','점수계산기':'match-scoreboard.html','행운 돌림판':'lucky-roulette.html','대회':'jungman-cup.html','이아깽 방송기록':'solo/','별풍선 집계':''})){
 const a=document.createElement('a');a.textContent=name;
 if(page){a.href='/'+page;a.target='_blank';a.rel='noopener noreferrer';a.title='기존 사이트에서 열기'}
 else {a.href='/starwave/';a.className='active'}
 nav.append(a);
}
const lock=document.createElement('button');lock.textContent='잠금';lock.onclick=async()=>{await fetch('/starwave/logout',{method:'POST'});location.reload()};nav.append(lock);
createRoot(document.getElementById('root')!).render(location.pathname.endsWith('/dusan')?<Dusan/>:<Dashboard/>);
import '../share/rank.css';
