'use client'
import {Moon,Sun} from 'lucide-react'
import {useEffect,useState} from 'react'

export default function Theme({en}:{en:boolean}){
 const [dark,setDark]=useState(false)
 useEffect(()=>{
   const media=window.matchMedia('(prefers-color-scheme: dark)')
   function apply(){
     let choice=''
     try{choice=localStorage.getItem('lennuleid-theme')||''}catch{}
     const on=choice==='dark'||(choice!=='light'&&media.matches)
     document.documentElement.dataset.theme=on?'dark':'light'
     setDark(on)
   }
   apply()
   media.addEventListener('change',apply)
   window.addEventListener('storage',apply)
   return ()=>{media.removeEventListener('change',apply);window.removeEventListener('storage',apply)}
 },[])
 function toggle(){
   const next=document.documentElement.dataset.theme==='dark'?'light':'dark'
   document.documentElement.dataset.theme=next
   setDark(next==='dark')
   try{localStorage.setItem('lennuleid-theme',next)}catch{}
 }
 return <button type="button" className="theme" aria-label={en?'Dark mode':'Tume režiim'} aria-pressed={dark} title={en?(dark?'Use light mode':'Use dark mode'):dark?'Lülita sisse hele režiim':'Lülita sisse tume režiim'} onClick={toggle}>
   <Moon aria-hidden="true"/><Sun aria-hidden="true"/>
 </button>
}
