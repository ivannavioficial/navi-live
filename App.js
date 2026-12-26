import React, { useState } from 'react';
import { SafeAreaView, ScrollView, View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';

const GOLD='#f5c542', PURPLE='#7b2ff7', DARK='#12051f', CARD='#24103d';
const rooms=[
 {name:'THE GOLDEN ROOM',desc:'Eleganza e Chat Esclusiva',live:'12,4K',icon:'👑'},
 {name:'Girls Night',desc:'Solo Ragazze',live:'8,1K',icon:'💗'},
 {name:'Relax Time',desc:'Musica e Relax',live:'5,7K',icon:'🌸'},
];
const gifts=[{n:'Rosa',i:'🌹',p:10},{n:'Cuore',i:'💖',p:50},{n:'Diamante',i:'💎',p:200},{n:'Corona',i:'👑',p:500}];

export default function App(){
 const [screen,setScreen]=useState('Home');
 const [coins,setCoins]=useState(1000);
 const [msg,setMsg]=useState('');
 function openRoom(r){setScreen('Live');setMsg('Sei entrato in '+r.name)}
 function spin(){const x=['💋 Bacio','🤗 Abbraccio','💃 Ballo','🎤 Canta','💖 Cuore'][Math.floor(Math.random()*5)];Alert.alert('Gioco della Bottiglia',x)}
 function sendGift(g){if(coins<g.p){Alert.alert('NAVICOIN','Coin insufficienti');return}setCoins(coins-g.p);Alert.alert('Regalo inviato',g.i+' '+g.n)}
 return(<SafeAreaView style={s.safe}>
  <ScrollView contentContainerStyle={s.page}>
   <View style={s.top}><Text style={s.bell}>🔔³</Text><View style={s.center}><Text style={s.crown}>👑</Text><Text style={s.logo}>NAVI LIVE</Text><Text style={s.sub}>Incontri • Amicizie • Divertimento</Text></View><TouchableOpacity style={s.coin} onPress={()=>setCoins(coins+100)}><Text style={s.coinT}>IvanNavi{'\n'}👑 Liv.1   🪙 {coins} NAVICOIN ＋</Text></TouchableOpacity></View>

   {screen==='Home'&&<>
    <View style={s.hero}>
     <View style={s.people}><Text style={s.person}>👩‍🦰</Text><View style={s.table}><Text style={s.tableI}>🍷 🌹 🕯️</Text></View><Text style={s.person}>👨‍💼</Text></View>
     <Text style={s.welcome}>Benvenuto in{'\n'}NAVI Live 💜</Text>
     <TouchableOpacity style={s.mainBtn} onPress={()=>setScreen('Live')}><Text style={s.mainBtnT}>👥  Entra nelle Stanze  →</Text></TouchableOpacity>
    </View>
    <View style={s.row}><Text style={s.h}>👥 Stanze <Text style={{color:PURPLE}}>Live</Text></Text><Text style={s.more}>Vedi tutte ›</Text></View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
     {rooms.map(r=><TouchableOpacity key={r.name} style={s.room} onPress={()=>openRoom(r)}><Text style={s.live}>● LIVE   👁 {r.live}</Text><Text style={s.roomI}>{r.icon}</Text><Text style={s.roomN}>{r.name}</Text><Text style={s.roomD}>{r.desc}</Text><Text style={s.enter}>Entra ›</Text></TouchableOpacity>)}
    </ScrollView>
    <TouchableOpacity style={s.bottle} onPress={spin}><View><Text style={s.bottleT}>Gioco della Bottiglia</Text><Text style={s.bottleD}>👥 Sfida i tuoi amici</Text><Text style={s.play}>Gioca ora →</Text></View><Text style={s.bottleI}>🍾💜</Text></TouchableOpacity>
    <View style={s.grid}>
     {[['🎁','Regali'],['🎵','Musica'],['👑','VIP'],['🎲','Giochi']].map(x=><TouchableOpacity key={x[1]} style={s.gridB} onPress={()=>setScreen(x[1]==='Regali'?'Regali':'Live')}><Text style={s.gridI}>{x[0]}</Text><Text style={s.gridT}>{x[1]}</Text></TouchableOpacity>)}
    </View>
   </>}

   {screen==='Live'&&<View style={s.panel}><Text style={s.h}>🔴 Stanze Live</Text>{msg?<Text style={s.msg}>{msg}</Text>:null}{rooms.map(r=><TouchableOpacity key={r.name} style={s.list} onPress={()=>openRoom(r)}><Text style={s.listT}>{r.icon} {r.name}{'\n'}{r.desc} • 👁 {r.live}</Text></TouchableOpacity>)}</View>}
   {screen==='Regali'&&<View style={s.panel}><Text style={s.h}>🎁 Regali</Text><Text style={s.msg}>Hai {coins} NAVICOIN</Text>{gifts.map(g=><TouchableOpacity key={g.n} style={s.list} onPress={()=>sendGift(g)}><Text style={s.listT}>{g.i} {g.n} — {g.p} coin</Text></TouchableOpacity>)}</View>}
   {screen==='Chat'&&<View style={s.panel}><Text style={s.h}>💬 Chat</Text><Text style={s.msg}>Nessun nuovo messaggio</Text></View>}
   {screen==='Profilo'&&<View style={s.panel}><Text style={s.h}>👤 IvanNavi 👑</Text><Text style={s.msg}>Livello 1{'\n'}{coins} NAVICOIN</Text></View>}
  </ScrollView>
  <View style={s.nav}>{[['🏠','Home'],['📹','Live'],['💬','Chat'],['🎁','Regali'],['👤','Profilo']].map(x=><TouchableOpacity key={x[1]} style={s.navB} onPress={()=>setScreen(x[1])}><Text style={[s.navI,screen===x[1]&&{color:GOLD}]}>{x[0]}</Text><Text style={[s.navT,screen===x[1]&&{color:GOLD}]}>{x[1]}</Text></TouchableOpacity>)}</View>
 </SafeAreaView>);
}
const s=StyleSheet.create({
 safe:{flex:1,backgroundColor:DARK},page:{padding:14,paddingBottom:30},
 top:{flexDirection:'row',alignItems:'flex-start',justifyContent:'space-between'},bell:{color:'#fff',fontSize:22},center:{alignItems:'center',flex:1},crown:{fontSize:30},logo:{color:GOLD,fontSize:34,fontWeight:'900',letterSpacing:2},sub:{color:'#e9d5ff',fontSize:11},
 coin:{borderWidth:1,borderColor:GOLD,borderRadius:18,padding:7},coinT:{color:'#fff',fontSize:11,fontWeight:'700'},
 hero:{marginTop:14,backgroundColor:'#2a0a4a',borderWidth:1,borderColor:GOLD,borderRadius:24,padding:18,overflow:'hidden'},
 people:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},person:{fontSize:82},table:{backgroundColor:'#160722',borderWidth:2,borderColor:GOLD,borderRadius:60,padding:18},tableI:{fontSize:24},
 welcome:{color:'#e879f9',fontSize:34,fontWeight:'900',fontStyle:'italic',marginTop:8},
 mainBtn:{backgroundColor:GOLD,borderRadius:30,padding:15,marginTop:14},mainBtnT:{textAlign:'center',fontSize:19,fontWeight:'900',color:'#201000'},
 row:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:22},h:{color:'#fff',fontSize:25,fontWeight:'900'},more:{color:'#e9d5ff'},
 room:{width:165,backgroundColor:CARD,borderWidth:1,borderColor:GOLD,borderRadius:18,padding:13,marginRight:12,marginTop:12},live:{color:'#ff4d6d',fontWeight:'900'},roomI:{fontSize:52,textAlign:'center',marginVertical:14},roomN:{color:GOLD,fontWeight:'900',textAlign:'center'},roomD:{color:'#fff',textAlign:'center',marginTop:5},enter:{color:GOLD,textAlign:'center',fontWeight:'900',marginTop:10},
 bottle:{marginTop:20,backgroundColor:'#3b0764',borderWidth:1,borderColor:PURPLE,borderRadius:20,padding:18,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},bottleT:{color:GOLD,fontSize:24,fontWeight:'900'},bottleD:{color:'#fff',marginTop:6},play:{backgroundColor:GOLD,alignSelf:'flex-start',paddingHorizontal:14,paddingVertical:8,borderRadius:20,marginTop:12,fontWeight:'900',overflow:'hidden'},bottleI:{fontSize:58},
 grid:{flexDirection:'row',justifyContent:'space-between',marginTop:22},gridB:{alignItems:'center',width:'23%'},gridI:{fontSize:38,backgroundColor:CARD,borderWidth:1,borderColor:GOLD,borderRadius:50,padding:16,overflow:'hidden'},gridT:{color:'#fff',marginTop:7,fontWeight:'700'},
 panel:{marginTop:24},msg:{color:'#e9d5ff',fontSize:17,marginVertical:14,lineHeight:26},list:{backgroundColor:CARD,borderWidth:1,borderColor:GOLD,borderRadius:16,padding:16,marginTop:12},listT:{color:'#fff',fontSize:17,lineHeight:25},
 nav:{flexDirection:'row',backgroundColor:'#1b0733',borderTopWidth:1,borderTopColor:GOLD,paddingVertical:9},navB:{flex:1,alignItems:'center'},navI:{fontSize:23,color:'#fff'},navT:{color:'#fff',fontSize:12}
});
