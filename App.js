import React, { useEffect, useState } from 'react';
import NaviDestinyGame from './src/NaviDestinyGame';
import {
  getCurrentSession, listenToAuthChanges, signIn, signUp, signOut,
  listPublicRooms, createPublicRoom, joinPublicRoom, leavePublicRoom,
  getRoomMembers, subscribeToRoomChanges,
} from './lib/naviBackend';
import {
  View, Text, Image, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, StatusBar, Alert, BackHandler
} from 'react-native';

const GOLD = '#E5BD72';
const BG = '#090B12';
const PANEL = '#171B2A';
const WHITE = '#F5F1E8';
const HOME_BG = '#09050E';

const gifts = [
  { name: 'Rosa Regale', icon: '🌹', price: 50, level: 1, type: 'Romantici' },
  { name: 'Bacio Stellare', icon: '💋', price: 100, level: 1, type: 'Romantici' },
  { name: 'Cuore di Cristallo', icon: '❤️', price: 150, level: 1, type: 'Romantici' },
  { name: 'Cappello VIP', icon: '🎩', price: 150, level: 3, type: 'Divertenti' },
  { name: 'Sigaretta Glamour', icon: '🚬', price: 100, level: 3, type: 'Divertenti' },
  { name: 'Orsetto d’Amore', icon: '🧸', price: 200, level: 5, type: 'Romantici' },
  { name: 'Farfalla Magica', icon: '🦋', price: 200, level: 5, type: 'Speciali' },
  { name: 'Corona Reale', icon: '👑', price: 200, level: 10, type: 'Lusso' },
  { name: 'Champagne', icon: '🍾', price: 250, level: 10, type: 'Lusso' },
  { name: 'Diamante', icon: '💎', price: 300, level: 15, type: 'Lusso' },
  { name: 'Auto Sportiva', icon: '🏎️', price: 500, level: 20, type: 'Lusso' },
  { name: 'Yacht Deluxe', icon: '🛥️', price: 600, level: 20, type: 'Lusso' },
  { name: 'Drago Leggendario', icon: '🐉', price: 700, level: 30, type: 'Speciali' },
  { name: 'Fuochi d’Artificio', icon: '🎆', price: 300, level: 30, type: 'Speciali' },
  { name: 'Cuore Diamante', icon: '💖', price: 800, level: 40, type: 'Speciali' },
  { name: 'Trofeo Leggendario', icon: '🏆', price: 1000, level: 50, type: 'Speciali' }
];

const people = [
  { name: 'Sofia', icon: '👩' },
  { name: 'Marco', icon: '👨' },
  { name: 'Elena', icon: '👩‍🦰' },
  { name: 'David', icon: '👨‍🦱' },
  { name: 'Anna', icon: '👩‍🦳' },
  { name: 'Luca', icon: '👨' }
];

export default function App() {
  const [page, setPage] = useState('home');
  const [history, setHistory] = useState([]);
  const [showDestiny, setShowDestiny] = useState(false);
  const [session, setSession] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authDisplayName, setAuthDisplayName] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  function navigate(nextPage) {
    if (nextPage === page) return;
    if (nextPage === 'rooms' && !session) {
      setAuthMode('login');
      setHistory(prev => [...prev, page]);
      setPage('login');
      return;
    }
    setHistory(prev => [...prev, page]);
    setPage(nextPage);
  }

  function goBack() {
    if (page === 'room' && showDestiny) {
      setShowDestiny(false);
      return true;
    }
    if (history.length > 0) {
      const previous = history[history.length - 1];
      setHistory(history.slice(0, -1));
      setPage(previous);
      return true;
    }
    if (page !== 'home') {
      setHistory([]);
      setPage('home');
      return true;
    }
    return false;
  }

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => goBack()
    );
    return () => subscription.remove();
  }, [page, history, showDestiny]);
  const [xp, setXp] = useState(0);
  const [coins, setCoins] = useState(1000);
  const [filter, setFilter] = useState('Tutti');
  const [name, setName] = useState('NAVI User');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [roomSearch, setRoomSearch] = useState('');
  const [roomFilter, setRoomFilter] = useState('Tutte');
  const [roomName, setRoomName] = useState('');
  const [roomTopic, setRoomTopic] = useState('');
  const [roomCapacity, setRoomCapacity] = useState(8);
  const [roomAccess, setRoomAccess] = useState('Pubblica');
  const [roomPassword, setRoomPassword] = useState('');
  const [joinPassword, setJoinPassword] = useState('');
  const [joinTarget, setJoinTarget] = useState(null);
  const [activeRoomId, setActiveRoomId] = useState(null);

  useEffect(() => {
    let mounted = true;
    const applySession = currentSession => {
      if (!mounted) return;
      setSession(currentSession);
      if (currentSession?.user) {
        const displayName = currentSession.user.user_metadata?.display_name
          || currentSession.user.email?.split('@')[0]
          || 'NAVI Player';
        setName(displayName);
      }
    };
    let unsubscribe = () => {};
    try {
      unsubscribe = listenToAuthChanges(applySession);
      getCurrentSession().then(applySession).catch(error => {
        if (mounted) Alert.alert('Connessione NAVI', error.message || 'Impossibile verificare la sessione.');
      });
    } catch (error) {
      // Keep the app shell usable when EAS environment variables are missing.
      // Authentication and online rooms remain unavailable until Supabase is configured.
      Alert.alert(
        'Configurazione NAVI',
        'L’app si è aperta, ma il servizio online non è configurato. Completa la configurazione Supabase per accedere e usare le stanze.'
      );
    }
    return () => { mounted = false; unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!session) {
      setRooms([]);
      return undefined;
    }
    let active = true;
    const refreshRooms = async () => {
      try {
        const latestRooms = await listPublicRooms();
        if (!active) return;
        let roomMembers = null;
        if (activeRoomId) {
          try { roomMembers = await getRoomMembers(activeRoomId); } catch (_) { roomMembers = null; }
        }
        if (!active) return;
        setRooms(latestRooms.map(room => room.id === activeRoomId && roomMembers
          ? { ...room, participants: roomMembers.map(member => member.name), occupied: roomMembers.length }
          : room));
      } catch (error) {
        if (active) Alert.alert('Stanze NAVI', error.message || 'Impossibile caricare le stanze online.');
      }
    };
    refreshRooms();
    const unsubscribe = subscribeToRoomChanges(refreshRooms);
    return () => { active = false; unsubscribe(); };
  }, [session?.user?.id, activeRoomId]);

  const level = Math.floor(xp / 100) + 1;
  const progress = xp % 100;
  const unlocked = gifts.filter(g => level >= g.level);
  const nextLevel = level * 100;

  function addXP(amount) {
    const oldLevel = level;
    const newXP = xp + amount;
    setXp(newXP);
    const newLevel = Math.floor(newXP / 100) + 1;
    if (newLevel > oldLevel) {
      Alert.alert(
        '✨ NUOVO LIVELLO!',
        `Complimenti! Sei arrivato al livello ${newLevel}!\nNuovi regali ti aspettano! 🎁`
      );
    } else {
      Alert.alert('Esperienza guadagnata', `Hai ricevuto ${amount} XP!`);
    }
  }

  function sendGift(gift) {
    if (level < gift.level) {
      Alert.alert('Regalo bloccato', `Raggiungi il livello ${gift.level} per sbloccare ${gift.name}.`);
      return;
    }
    if (coins < gift.price) {
      Alert.alert('Monete insufficienti', 'Non hai abbastanza monete dimostrative.');
      return;
    }
    setCoins(coins - gift.price);
    Alert.alert('🎁 Regalo inviato!', `${gift.name} è stato inviato!`);
  }

  const activeRoom = rooms.find(r => r.id === activeRoomId);
  const visibleRooms = rooms.filter(r =>
    r.name.toLowerCase().includes(roomSearch.trim().toLowerCase()) &&
    (roomFilter === 'Tutte' ||
     (roomFilter === 'Posti liberi' && r.occupied < r.capacity) ||
     r.access === roomFilter)
  );

  async function createRoom() {
    const cleanName = roomName.trim();
    if (!cleanName) {
      Alert.alert('Nome mancante', 'Dai un nome alla tua stanza.');
      return;
    }
    if (!session) {
      setAuthMode('login');
      setPage('login');
      return;
    }
    if (roomAccess === 'Privata') {
      Alert.alert('Stanze private', 'L’accesso privato con invito sicuro sarà attivato in una fase successiva. Per ora crea una stanza pubblica.');
      return;
    }
    try {
      const roomId = await createPublicRoom(cleanName, roomTopic, roomCapacity);
      const latestRooms = await listPublicRooms();
      const members = await getRoomMembers(roomId);
      setRooms(latestRooms.map(room => room.id === roomId
        ? { ...room, participants: members.map(member => member.name), occupied: members.length }
        : room));
      setActiveRoomId(roomId);
      setShowDestiny(false);
      setRoomName('');
      setRoomTopic('');
      setRoomCapacity(8);
      setRoomAccess('Pubblica');
      setRoomPassword('');
      setHistory([]);
      setPage('room');
    } catch (error) {
      Alert.alert('Creazione stanza', error.message || 'Non è stato possibile creare la stanza.');
    }
  }

  async function joinRoom(room) {
    if (!session) {
      setAuthMode('login');
      setPage('login');
      return;
    }
    if (room.access === 'Privata') {
      Alert.alert('Stanza privata', 'Questa stanza richiede un invito privato, funzione che stiamo preparando.');
      return;
    }
    try {
      await joinPublicRoom(room.id);
      const [latestRooms, members] = await Promise.all([
        listPublicRooms(),
        getRoomMembers(room.id),
      ]);
      setRooms(latestRooms.map(item => item.id === room.id
        ? { ...item, participants: members.map(member => member.name), occupied: members.length }
        : item));
      setShowDestiny(false);
      setActiveRoomId(room.id);
      setHistory([]);
      setPage('room');
    } catch (error) {
      Alert.alert('Ingresso nella stanza', error.message || 'Non è stato possibile entrare nella stanza.');
    }
  }

  function confirmPrivateJoin() {
    setJoinTarget(null);
    Alert.alert('Stanze private', 'Gli inviti privati sicuri saranno attivati in una fase successiva.');
  }

  async function leaveRoom() {
    setShowDestiny(false);
    if (!activeRoomId) {
      setPage('rooms');
      return;
    }
    try {
      await leavePublicRoom(activeRoomId);
      const latestRooms = await listPublicRooms();
      setRooms(latestRooms);
      setActiveRoomId(null);
      setHistory([]);
      setPage('rooms');
    } catch (error) {
      Alert.alert('Uscita dalla stanza', error.message || 'Non è stato possibile uscire dalla stanza.');
    }
  }

  function sendMessage() {
    if (!message.trim()) return;
    setMessages([...messages, { name, text: message.trim() }]);
    setMessage('');
  }

  function Button({ title, onPress, secondary }) {
    return (
      <TouchableOpacity
        style={[styles.button, secondary && styles.secondary]}
        onPress={onPress}
      >
        <Text style={styles.buttonText}>{title}</Text>
      </TouchableOpacity>
    );
  }

  function Header({ title }) {
    return (
      <View style={styles.header}>
        <TouchableOpacity onPress={goBack}>
          <Text style={styles.back}>‹ Indietro</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{title}</Text>
        <View style={{ width: 65 }} />
      </View>
    );
  }

  function LevelPanel() {
    return (
      <View style={styles.panel}>
        <Text style={styles.goldTitle}>IL TUO LIVELLO</Text>
        <Text style={styles.levelNumber}>LIVELLO {level}</Text>
        <View style={styles.progressBackground}>
          <View style={[styles.progressBar, { width: `${progress}%` }]} />
        </View>
        <Text style={styles.smallText}>{progress}/100 XP per il prossimo livello</Text>
        <Text style={styles.smallText}>🪙 {coins} monete dimostrative</Text>
        <Text style={styles.smallText}>{unlocked.length} regali sbloccati su {gifts.length}</Text>
        <Button title="⭐ PROVA: GUADAGNA 50 XP" onPress={() => addXP(50)} />
        <Text style={styles.smallText}>Pulsante di prova: i punti non sono ancora salvati online.</Text>
      </View>
    );
  }

  function GiftCatalog() {
    const categories = ['Tutti', 'Romantici', 'Divertenti', 'Lusso', 'Speciali'];
    const visibleGifts = gifts.filter(g => filter === 'Tutti' || g.type === filter);

    return (
      <>
        <View style={styles.filterRow}>
          {categories.map(c => (
            <TouchableOpacity
              key={c}
              onPress={() => setFilter(c)}
              style={[styles.filter, filter === c && styles.activeFilter]}
            >
              <Text style={styles.filterText}>{c}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.giftGrid}>
          {visibleGifts.map(g => {
            const locked = level < g.level;
            return (
              <TouchableOpacity
                key={g.name}
                style={[styles.giftCard, locked && styles.locked]}
                onPress={() => sendGift(g)}
              >
                <Text style={styles.giftIcon}>{locked ? '🔒' : g.icon}</Text>
                <Text style={styles.giftName}>{g.name}</Text>
                <Text style={styles.price}>🪙 {g.price}</Text>
                <Text style={styles.unlock}>
                  {locked ? `Livello ${g.level}` : 'SBLOCCATO'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle={'light-content'} backgroundColor={page === 'home' ? '#09050E' : BG} />

      {page === 'home' && (
        <ScrollView style={styles.homeScreen} contentContainerStyle={styles.homeContent} showsVerticalScrollIndicator={false}>
          <View style={styles.luxTop}>
            <TouchableOpacity style={styles.luxMenu} onPress={() => navigate('profile')}>
              <Text style={styles.luxMenuText}>☰</Text>
            </TouchableOpacity>
            <View style={styles.luxBrand}>
              <Text style={styles.luxCrown}>♛</Text>
              <Text style={styles.luxLogo}>NAVI <Text style={styles.luxLogoLive}>LIVE</Text></Text>
              <Text style={styles.luxTagline}>Incontri • Amicizie • Divertimento</Text>
            </View>
            <TouchableOpacity style={styles.luxBell} onPress={() => Alert.alert('Notifiche', 'Non hai nuove notifiche.')}>
              <Text style={styles.luxBellIcon}>🔔</Text><Text style={styles.luxBellDot}>3</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.luxHero}>
            <Image source={require('./Meta_AI_973633503_1179998038121192_4778728585011356593_n_20261227_000332.webp')} style={styles.luxHeroImage} resizeMode="stretch" />
            <View style={styles.luxHeroShade} />
            <View style={styles.luxHeroCopy}>
              <Text style={styles.luxWelcome}>Benvenuto</Text>
              <Text style={styles.luxWelcomeName}>in NAVI Live</Text>
              <Text style={styles.luxHeroHeart}>♡</Text>
            </View>
            <TouchableOpacity style={styles.luxHeroButton} onPress={() => navigate('rooms')}>
              <Text style={styles.luxHeroButtonIcon}>▶</Text>
              <Text style={styles.luxHeroButtonText}>Entra nelle Stanze</Text>
              <Text style={styles.luxHeroButtonArrow}>›</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.luxSectionHead}>
            <Text style={styles.luxSectionTitle}>⭐ Stanze Live</Text>
            <TouchableOpacity onPress={() => navigate('rooms')}><Text style={styles.luxSeeAll}>Vedi tutte ›</Text></TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.luxRoomRow}>
            {[
              {id:'featured-golden',name:'THE GOLDEN ROOM',sub:'Gioco della Bottiglia • Musica • Chat',image:'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=900&auto=format&fit=crop&q=90',mark:'♛'},
              {id:'featured-girls',name:'NAVI DESTINY • CARTE',sub:'Carte del Destino • Sfida a due',image:'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=900&auto=format&fit=crop&q=90',mark:'♥'},
              {id:'featured-relax',name:'NAVI DESTINY • BACIO',sub:'Sfida del bacio • Doppio consenso',image:'https://images.unsplash.com/photo-1511988617509-a57c8a288659?w=900&auto=format&fit=crop&q=90',mark:'♫'}
            ].map(item => {
              const room = rooms.find(r => r.id === item.id);
              const count = room ? room.occupied : 0;
              const capacity = room ? room.capacity : 8;
              return (
                <TouchableOpacity key={item.id} style={styles.luxRoomCard} onPress={() => room ? joinRoom(room) : navigate('rooms')}>
                  <Image source={{uri:item.image}} style={styles.luxRoomImage} resizeMode="cover" />
                  <View style={styles.luxRoomShade}/>
                  <View style={styles.luxRoomOnline}><View style={styles.luxOnlineDot}/><Text style={styles.luxLiveBadgeText}>{room ? count + ' online' : 'SCOPRI'}</Text></View>
                  <View style={styles.luxRoomCapacity}><Text style={styles.luxRoomCapacityText}>{count}/{capacity}</Text></View>
                  <View style={styles.luxRoomCaption}>
                    <Text style={styles.luxRoomName}>{item.mark} {item.name}</Text>
                    <Text style={styles.luxRoomSub}>{item.sub}</Text>
                    <View style={styles.luxRoomEnter}><Text style={styles.luxRoomEnterText}>Entra ›</Text></View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <TouchableOpacity style={styles.luxBottleBanner} onPress={() => navigate('rooms')}>
            <Image source={{uri:'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=1000&auto=format&fit=crop&q=90'}} style={styles.luxBottleImage} resizeMode="cover"/>
            <View style={styles.luxBottleShade}/>
            <View style={styles.luxBottleWords}>
              <Text style={styles.luxBottleTitle}>Gioco della Bottiglia</Text>
              <Text style={styles.luxBottleSub}>Sfida i tuoi amici!</Text>
              <View style={styles.luxBottleButton}><Text style={styles.luxBottleButtonText}>Gioca ora  ▶</Text></View>
            </View>
          </TouchableOpacity>

          <View style={styles.luxQuickRow}>
            <TouchableOpacity style={styles.luxQuickItem} onPress={() => navigate('gifts')}><View style={styles.luxQuickCircle}><Text style={styles.luxQuickEmoji}>🌹</Text></View><Text style={styles.luxQuickLabel}>Regali</Text></TouchableOpacity>
            <TouchableOpacity style={styles.luxQuickItem} onPress={() => navigate('rooms')}><View style={styles.luxQuickCircle}><Text style={styles.luxQuickEmoji}>🎧</Text></View><Text style={styles.luxQuickLabel}>Musica</Text></TouchableOpacity>
            <TouchableOpacity style={styles.luxQuickItem} onPress={() => navigate('profile')}><View style={styles.luxQuickCircle}><Text style={styles.luxQuickEmoji}>💎</Text></View><Text style={styles.luxQuickLabel}>VIP</Text></TouchableOpacity>
            <TouchableOpacity style={styles.luxQuickItem} onPress={() => navigate('rooms')}><View style={styles.luxQuickCircle}><Text style={styles.luxQuickEmoji}>🎮</Text></View><Text style={styles.luxQuickLabel}>Giochi</Text></TouchableOpacity>
          </View>

          <View style={styles.luxProfileBar}>
            <View style={styles.luxProfileAvatar}><Image source={{uri:'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&auto=format&fit=crop&q=85'}} style={styles.luxProfileAvatarImage}/></View>
            <View style={styles.luxProfileInfo}>
              <Text style={styles.luxProfileName}>{name === 'NAVI User' ? 'IvanNavi' : name}  👑</Text>
              <Text style={styles.luxProfileLevel}>♟ Liv. {level}</Text>
              <View style={styles.luxProfileProgress}><View style={[styles.luxProfileProgressFill,{width:progress+'%'}]}/></View>
            </View>
            <View style={styles.luxProfileCoin}><Text style={styles.luxCoinN}>N</Text></View>
            <View><Text style={styles.luxCoinValue}>{coins.toLocaleString('it-IT')}</Text><Text style={styles.luxCoinLabel}>NAVICOIN</Text></View>
            <TouchableOpacity onPress={() => Alert.alert('NAVICOIN', 'Il portafoglio e gli acquisti saranno attivati quando collegheremo i pagamenti.') }><Text style={styles.luxPlus}>＋</Text></TouchableOpacity>
          </View>
          <Text style={styles.luxFooter}>NAVI LIVE  •  SOLO MAGGIORENNI 18+</Text>
        </ScrollView>
      )}

      {page === 'rooms' && (
        <ScrollView contentContainerStyle={styles.content}>
          <Header title="Esplora le stanze" />
          <Text style={styles.logo}>NAVI <Text style={styles.gold}>ROOMS</Text></Text>
          <Text style={styles.description}>Entra in una partita del Gioco della Bottiglia oppure crea la tua stanza NAVI DESTINY.</Text>
          <TextInput style={styles.input} placeholder="Cerca per nome..." placeholderTextColor="#A99582" value={roomSearch} onChangeText={setRoomSearch} />
          <View style={styles.filterRow}>
            {['Tutte', 'Posti liberi', 'Pubblica', 'Privata'].map(v => (
              <TouchableOpacity key={v} onPress={() => setRoomFilter(v)} style={[styles.filter, roomFilter === v && styles.activeFilter]}>
                <Text style={styles.filterText}>{v}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Button title="＋ CREA UNA STANZA" onPress={() => navigate('createRoom')} />
          {visibleRooms.length === 0 ? (
            <View style={styles.panel}>
              <Text style={styles.roomIcon}>🥂</Text>
              <Text style={styles.roomTitle}>Nessuna stanza disponibile</Text>
              <Text style={styles.smallText}>Crea tu la prima stanza oppure modifica la ricerca.</Text>
            </View>
          ) : visibleRooms.map(r => (
            <TouchableOpacity key={r.id} style={styles.roomCard} onPress={() => joinRoom(r)}>
              <Text style={styles.roomIcon}>🥂</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.roomTitle}>{r.name}</Text>
                <Text style={styles.smallText}>{r.topic}</Text>
                <Text style={styles.online}>● {r.occupied}/{r.capacity} persone • {r.capacity-r.occupied} posti liberi</Text>
                <Text style={styles.smallText}>{r.access === 'Privata' ? '🔒 Privata' : '🌐 Pubblica'} • Creatore: {r.owner}</Text>
              </View>
              <Text style={styles.arrow}>›</Text>
            </TouchableOpacity>
          ))}
          <Text style={styles.smallText}>Le stanze pubbliche sono caricate dal database NAVI Live. Partite, punteggi, chat e regali restano ancora in fase demo.</Text>
        </ScrollView>
      )}

      {page === 'createRoom' && (
        <ScrollView contentContainerStyle={styles.content}>
          <Header title="Crea una stanza" />
          <Text style={styles.logo}>NUOVA <Text style={styles.gold}>STANZA</Text></Text>
          <Text style={styles.description}>Crea una stanza dedicata al Gioco della Bottiglia NAVI DESTINY.</Text>
          <Text style={styles.fieldLabel}>NOME DELLA STANZA</Text>
          <TextInput style={styles.input} placeholder="Es. Golden Lounge" placeholderTextColor="#A99582" value={roomName} onChangeText={setRoomName} maxLength={32} />
          <Text style={styles.fieldLabel}>DESCRIZIONE</Text>
          <TextInput style={styles.input} placeholder="Es. Carte del Destino, sfide e baci consensuali" placeholderTextColor="#A99582" value={roomTopic} onChangeText={setRoomTopic} maxLength={80} />
          <Text style={styles.fieldLabel}>CAPIENZA MASSIMA</Text>
          <View style={styles.filterRow}>
            {[4, 8, 12, 20].map(n => (
              <TouchableOpacity key={n} onPress={() => setRoomCapacity(n)} style={[styles.filter, roomCapacity === n && styles.activeFilter]}>
                <Text style={styles.filterText}>{n} persone</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.fieldLabel}>TIPO DI ACCESSO</Text>
          <View style={styles.filterRow}>
            {['Pubblica', 'Privata'].map(v => (
              <TouchableOpacity key={v} onPress={() => setRoomAccess(v)} style={[styles.filter, roomAccess === v && styles.activeFilter]}>
                <Text style={styles.filterText}>{v}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {roomAccess === 'Privata' && (
            <TextInput style={styles.input} placeholder="Password (almeno 4 caratteri)" placeholderTextColor="#A99582" value={roomPassword} onChangeText={setRoomPassword} secureTextEntry />
          )}
          <Button title="🥂 CREA E ENTRA" onPress={createRoom} />
          <Text style={styles.smallText}>Questa versione salva le stanze solo sul dispositivo.</Text>
        </ScrollView>
      )}

      {page === 'room' && (
        <ScrollView contentContainerStyle={styles.content}>
          <Header title="Stanza live" />
          {activeRoom ? (
            showDestiny ? (
              <NaviDestinyGame playerName={name} roomId={activeRoomId} userId={session?.user?.id} onExit={() => setShowDestiny(false)} />
            ) : (
            <>
              <Text style={styles.logo}>{activeRoom.name}</Text>
              <View style={styles.hero}>
                <Text style={styles.heroTag}>NAVI LIVE • 18+ • {activeRoom.access.toUpperCase()}</Text>
                <Text style={styles.heroTitle}>{activeRoom.topic}</Text>
                <Text style={styles.heroText}>{activeRoom.participants.length} di {activeRoom.capacity} partecipanti</Text>
              </View>
              <Button title="🎯 APRI NAVI DESTINY" onPress={() => setShowDestiny(true)} />
              <Text style={styles.section}>PARTECIPANTI</Text>
              <View style={styles.peopleGrid}>
                {activeRoom.participants.map((person, i) => (
                  <View key={person + i} style={styles.person}>
                    <Text style={styles.avatar}>👤</Text>
                    <Text style={styles.personName}>{person}</Text>
                    {person === activeRoom.owner && <Text style={styles.smallText}>Creatore</Text>}
                  </View>
                ))}
              </View>
              <Button title="💬 APRI CHAT" onPress={() => navigate('chat')} />
              <Button title="🎁 REGALI" onPress={() => navigate('gifts')} />
              <Button title="ESCI DALLA STANZA" onPress={leaveRoom} secondary />
            </>
            )
          ) : (
            <Button title="TORNA ALLE STANZE" onPress={() => navigate('rooms')} />
          )}
        </ScrollView>
      )}

      {joinTarget && (
        <View style={styles.joinOverlay}>
          <View style={styles.panel}>
            <Text style={styles.goldTitle}>STANZA PRIVATA</Text>
            <Text style={styles.description}>{joinTarget.name}</Text>
            <TextInput style={styles.input} placeholder="Inserisci la password" placeholderTextColor="#A99582" secureTextEntry value={joinPassword} onChangeText={setJoinPassword} />
            <Button title="ENTRA" onPress={confirmPrivateJoin} />
            <Button title="ANNULLA" secondary onPress={() => setJoinTarget(null)} />
          </View>
        </View>
      )}

      {page === 'gifts' && (
        <ScrollView contentContainerStyle={styles.content}>
          <Header title="Regali virtuali" />
          <Text style={styles.logo}>NAVI <Text style={styles.gold}>GIFTS</Text></Text>
          <Text style={styles.description}>Sali di livello e sblocca nuovi regali!</Text>
          <LevelPanel />
          <Text style={styles.section}>CATALOGO REGALI</Text>
          <GiftCatalog />
        </ScrollView>
      )}

      {page === 'chat' && (
        <View style={{ flex: 1 }}>
          <Header title="Chat di gruppo" />
          <ScrollView contentContainerStyle={styles.content}>
            {messages.map((m, i) => (
              <View key={i} style={styles.message}>
                <Text style={styles.messageName}>{m.name}</Text>
                <Text style={styles.messageText}>{m.text}</Text>
              </View>
            ))}
          </ScrollView>
          <View style={styles.chatInput}>
            <TextInput
              style={styles.input}
              placeholder="Scrivi un messaggio..."
              placeholderTextColor="#A99582"
              value={message}
              onChangeText={setMessage}
            />
            <TouchableOpacity style={styles.send} onPress={sendMessage}>
              <Text style={styles.buttonText}>INVIA</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.smallText}>Chat dimostrativa: i messaggi non sono online.</Text>
        </View>
      )}

      {page === 'friends' && (
        <ScrollView contentContainerStyle={styles.content}>
          <Header title="Amici" />
          <Text style={styles.title}>La tua community</Text>
          {people.map(p => (
            <View key={p.name} style={styles.roomCard}>
              <Text style={styles.avatar}>{p.icon}</Text>
              <Text style={styles.roomTitle}>{p.name}</Text>
              <Text style={styles.online}>● Demo</Text>
            </View>
          ))}
          <Text style={styles.smallText}>Profili di esempio, non utenti reali.</Text>
        </ScrollView>
      )}

      {page === 'profile' && (
        <ScrollView contentContainerStyle={styles.content}>
          <Header title="Il mio profilo" />
          <Text style={styles.avatarLarge}>👤</Text>
          <Text style={styles.title}>{name}</Text>
          <LevelPanel />
          {session ? (
            <>
              <Text style={styles.smallText}>Account: {session.user.email}</Text>
              <Button title="ESCI DALL’ACCOUNT" onPress={async () => {
                try { await signOut(); setActiveRoomId(null); setPage('home'); }
                catch (error) { Alert.alert('Disconnessione', error.message || 'Impossibile uscire.'); }
              }} secondary />
            </>
          ) : (
            <Button title="ACCEDI / CREA ACCOUNT" onPress={() => { setAuthMode('login'); setPage('login'); }} />
          )}
        </ScrollView>
      )}

      {page === 'login' && (
        <ScrollView contentContainerStyle={styles.content}>
          <Header title="Accesso" />
          <Text style={styles.logo}>NAVI <Text style={styles.gold}>LIVE</Text></Text>
          <Text style={styles.title}>Bentornato!</Text>
          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor="#A99582"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor="#A99582"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          {authMode === 'signup' && (
            <TextInput
              style={styles.input}
              placeholder="Nome da mostrare"
              placeholderTextColor="#A99582"
              value={authDisplayName}
              onChangeText={setAuthDisplayName}
              maxLength={32}
            />
          )}
          <Button title={authBusy ? 'ATTENDI...' : authMode === 'login' ? 'ACCEDI' : 'CREA ACCOUNT'} onPress={async () => {
            if (authBusy) return;
            if (!email.trim() || !password.trim()) {
              Alert.alert('Attenzione', 'Inserisci email e password.');
              return;
            }
            if (password.length < 6) {
              Alert.alert('Password', 'Usa almeno 6 caratteri.');
              return;
            }
            setAuthBusy(true);
            try {
              if (authMode === 'signup') {
                const result = await signUp(email, password, authDisplayName || email.split('@')[0]);
                if (!result.session) {
                  Alert.alert('Controlla la tua email', 'Apri il messaggio di conferma ricevuto da Supabase. Dopo la conferma potrai accedere.');
                } else {
                  setHistory([]);
                  setPage('home');
                  Alert.alert('Benvenuto in NAVI Live', 'Account creato e accesso effettuato.');
                }
              } else {
                await signIn(email, password);
                setHistory([]);
                setPage('home');
                Alert.alert('Accesso riuscito', 'Sei entrato in NAVI Live.');
              }
            } catch (error) {
              Alert.alert('Accesso NAVI', error.message || 'Operazione non riuscita.');
            } finally {
              setAuthBusy(false);
            }
          }} />
          <Button
            title={authMode === 'login' ? 'NON HAI UN ACCOUNT? REGISTRATI' : 'HAI GIÀ UN ACCOUNT? ACCEDI'}
            secondary
            onPress={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
          />
          <Text style={styles.smallText}>Account online Supabase. La verifica dell’età 18+ e le funzioni di gioco online saranno completate prima del lancio pubblico.</Text>
        </ScrollView>
      )}

      {page !== 'login' && (
        <View style={[styles.navBar, page === 'home' && styles.homeNavBar]}>
          {[
            { key: 'home', icon: '⌂', label: 'HOME' },
            { key: 'rooms', icon: '▣', label: 'LIVE' },
            { key: 'chat', icon: '▤', label: 'CHAT' },
            { key: 'gifts', icon: '♕', label: 'REGALI' },
            { key: 'profile', icon: '♙', label: 'PROFILO' }
          ].map(item => (
            <TouchableOpacity
              key={item.key}
              style={styles.navItem}
              onPress={() => {
                setHistory([]);
                setPage(item.key);
              }}
            >
              <Text style={[styles.navIcon, page === item.key && styles.navActive, page === 'home' && styles.homeNavIcon, page === 'home' && page === item.key && styles.homeNavSelected]}>
                {item.icon}
              </Text>
              <Text style={[styles.navText, page === item.key && styles.navActive, page === 'home' && styles.homeNavText, page === 'home' && page === item.key && styles.homeNavSelected]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  homeScreen: { flex: 1, backgroundColor: '#08030D' },
  homeContent: { paddingHorizontal: 13, paddingTop: 5, paddingBottom: 112 },
  luxTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2, minHeight: 70 },
  luxMenu: { width: 34, height: 38, alignItems: 'center', justifyContent: 'center' },
  luxMenuText: { color: '#F6D17A', fontSize: 22, fontWeight: '700' },
  luxBell: { width: 34, height: 38, alignItems: 'center', justifyContent: 'center', marginRight: 2 },
  luxBellIcon: { color: '#F6D17A', fontSize: 17 },
  luxBellDot: { position: 'absolute', top: -3, right: -3, backgroundColor: '#D92D54', color: '#FFF', fontSize: 8, fontWeight: '900', minWidth: 14, height: 14, borderRadius: 7, textAlign: 'center', overflow: 'hidden' },
  luxBrand: { flex: 1, alignItems: 'center', paddingRight: 3 },
  luxCrown: { color: '#F6CB65', fontSize: 24, marginBottom: -8 },
  luxLogo: { color: '#F7D88A', fontSize: 27, fontWeight: '900', letterSpacing: 2, textShadowColor: '#A66BDE', textShadowRadius: 9 },
  luxLogoLive: { fontSize: 19, letterSpacing: 3 },
  luxTagline: { color: '#F2D18A', fontSize: 9, letterSpacing: 0.4, marginTop: 1 },
  luxAccount: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1C1027', borderWidth: 1, borderColor: '#C79A4D', borderRadius: 28, paddingHorizontal: 7, paddingVertical: 6 },
  luxAvatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#68428A', borderWidth: 1, borderColor: '#E8C66E', alignItems: 'center', justifyContent: 'center' },
  luxAvatarText: { color: '#FFF0C2', fontSize: 17, fontWeight: '900' },
  luxAccountInfo: { marginHorizontal: 5 },
  luxAccountName: { color: '#FFF0D0', fontSize: 9, fontWeight: '800' },
  luxAccountLevel: { color: '#E9C66D', fontSize: 8, marginTop: 2 },
  luxCoin: { width: 25, height: 25, borderRadius: 13, backgroundColor: '#DDAE36', alignItems: 'center', justifyContent: 'center', marginLeft: 3, borderWidth: 1, borderColor: '#FFE7A0' },
  luxCoinN: { color: '#5A3510', fontWeight: '900', fontSize: 15 },
  luxCoinValue: { color: '#FFF0C2', fontSize: 10, fontWeight: '900' },
  luxCoinLabel: { color: '#D9C08D', fontSize: 6 },
  luxPlus: { color: '#F8D77C', fontSize: 20, marginLeft: 5 },
  luxHero: { height: 325, borderRadius: 0, overflow: 'hidden', borderWidth: 0, marginHorizontal: -13, marginBottom: 12, backgroundColor: '#28112D', justifyContent: 'flex-end' },
  luxHeroImage: { position: 'absolute', width: '100%', height: '260%', top: -70 },
  luxHeroShade: { ...StyleSheet.absoluteFillObject, backgroundColor: '#16051A35' },
  luxHeroBrand: { alignItems: 'center', marginBottom: 14 },
  luxHeroCopy: { position: 'absolute', right: 7, top: 70, width: '48%', alignItems: 'center', opacity: 0 },
  luxHeroHeart: { color: '#FFD36B', fontSize: 55, lineHeight: 62, textShadowColor: '#F3A5FF', textShadowRadius: 14 },
  luxAgePill: { position: 'absolute', left: 12, right: 12, bottom: 63, backgroundColor: '#120A19DD', borderWidth: 1, borderColor: '#D9A94F', borderRadius: 14, paddingVertical: 8, alignItems: 'center' },
  luxAgePillText: { color: '#F8D88B', fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  luxWelcome: { color: '#FBE8FF', fontSize: 24, fontStyle: 'italic', fontWeight: '600', textShadowColor: '#B44EFF', textShadowRadius: 12 },
  luxWelcomeName: { color: '#F7C9FF', fontSize: 34, fontStyle: 'italic', fontWeight: '900', textShadowColor: '#A22FFF', textShadowRadius: 18 },
  luxHeroButton: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', width: '82%', justifyContent: 'center', marginBottom: 15, backgroundColor: 'transparent', borderRadius: 28, paddingVertical: 12, paddingHorizontal: 12, borderWidth: 0, elevation: 0, opacity: 0 },
  luxHeroButtonIcon: { color: '#4B2B17', fontSize: 18, marginRight: 8 },
  luxHeroButtonText: { color: '#28131C', fontSize: 14, fontWeight: '900' },
  luxHeroButtonArrow: { color: '#4B2B17', fontSize: 17, marginLeft: 12 },
  luxHeroLive: { position: 'absolute', right: 12, bottom: 10, color: '#FFE6B1', fontSize: 9, fontWeight: '900' },
  luxSectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, marginTop: 2 },
  luxSectionTitle: { color: '#FFF0D0', fontSize: 20, fontWeight: '900' },
  luxPurple: { color: '#D67BFF' },
  luxSeeAll: { color: '#E4B7FF', fontSize: 10, fontWeight: '800' },
  luxRoomRow: { flexDirection: 'row', paddingBottom: 7, paddingRight: 4, marginBottom: 8 },
  luxRoomCard: { width: 174, height: 166, marginRight: 10, borderRadius: 15, overflow: 'hidden', borderWidth: 1.5, borderColor: '#E8B95D', backgroundColor: '#28112D' },
  luxRoomImage: { width: '100%', height: '100%', position: 'absolute' },
  luxRoomShade: { ...StyleSheet.absoluteFillObject, backgroundColor: '#10051655' },
  luxRoomOnline: { position: 'absolute', top: 9, left: 9, flexDirection: 'row', alignItems: 'center', backgroundColor: '#09070DDC', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 5 },
  luxOnlineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#49E07B', marginRight: 5 },
  luxRoomCapacity: { position: 'absolute', top: 9, right: 9, backgroundColor: '#09070DDC', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 5 },
  luxRoomCapacityText: { color: '#FFF', fontSize: 10, fontWeight: '900' },
  luxRoomEnter: { alignSelf: 'flex-end', backgroundColor: '#F1C45A', borderRadius: 18, paddingHorizontal: 15, paddingVertical: 6, marginTop: 7 },
  luxRoomEnterText: { color: '#27121D', fontSize: 11, fontWeight: '900' },
  luxLiveBadge: { position: 'absolute', top: 7, left: 6, backgroundColor: '#B7194D', borderRadius: 9, paddingHorizontal: 6, paddingVertical: 3 },
  luxLiveBadgeText: { color: '#FFF', fontSize: 7, fontWeight: '900' },
  luxRoomEye: { position: 'absolute', top: 8, right: 5, color: '#FFF', fontSize: 8, fontWeight: '900' },
  luxRoomCaption: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#160719E8', paddingVertical: 7, paddingHorizontal: 8 },
  luxRoomName: { color: '#F8D88B', fontSize: 10, fontWeight: '900' },
  luxRoomSub: { color: '#FFF0DF', fontSize: 8, marginTop: 2 },
  luxRoomPeople: { color: '#FFF', fontSize: 11, marginTop: 2 },
  luxYourRooms: { marginTop: -8, marginBottom: 15, padding: 9, borderRadius: 10, backgroundColor: '#21102A' },
  luxYourRoomsText: { color: '#DCC1E8', fontSize: 9, textAlign: 'center' },
  luxBottleBanner: { height: 105, borderRadius: 17, overflow: 'hidden', borderWidth: 1.2, borderColor: '#B65BDD', marginBottom: 12, justifyContent: 'center', backgroundColor: '#28102F' },
  luxBottleImage: { position: 'absolute', width: '100%', height: '100%' },
  luxBottleShade: { ...StyleSheet.absoluteFillObject, backgroundColor: '#21052D99' },
  luxBottleWords: { paddingLeft: 15, width: '78%' },
  luxBottleTitle: { color: '#F7D58A', fontSize: 18, fontStyle: 'italic', fontWeight: '700' },
  luxBottleSub: { color: '#EEDAF7', fontSize: 12, marginTop: 4 },
  luxBottleButton: { backgroundColor: '#F1C45A', borderRadius: 18, alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 7, marginTop: 9 },
  luxBottleButtonText: { color: '#27121D', fontSize: 10, fontWeight: '900' },
  luxBottleEmoji: { position: 'absolute', right: 12, top: 34, fontSize: 56 },
  luxQuickRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, paddingTop: 2 },
  luxQuickItem: { width: '23.5%', alignItems: 'center', backgroundColor: '#170E20', borderWidth: 1.2, borderColor: '#C89554', borderRadius: 14, paddingVertical: 8 },
  luxQuickCircle: { width: 45, height: 43, borderRadius: 10, backgroundColor: 'transparent', borderWidth: 0, alignItems: 'center', justifyContent: 'center' },
  luxQuickEmoji: { color: '#E9B8FF', fontSize: 31, textShadowColor: '#B34DFF', textShadowRadius: 9 },
  luxQuickLabel: { color: '#F3E5F8', fontSize: 10, fontWeight: '700', marginTop: 2 },
  luxCreateRoom: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1A1025', borderWidth: 1, borderColor: '#A67A4A', borderRadius: 16, padding: 13, marginBottom: 12 },
  luxCreateIcon: { color: '#F5CE6B', fontSize: 27, marginRight: 12 },
  luxCreateTitle: { color: '#FFE5A0', fontSize: 13, fontWeight: '900' },
  luxCreateSub: { color: '#D2BBD9', fontSize: 9, marginTop: 4 },
  luxCreateArrow: { color: '#F5CE6B', fontSize: 25 },
  luxProfileBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1A1028', borderWidth: 1.5, borderColor: '#B45DDB', borderRadius: 24, padding: 8, marginTop: 2, marginBottom: 7, elevation: 8 },
  luxProfileAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#654080', borderWidth: 2, borderColor: '#F4CB67', alignItems: 'center', justifyContent: 'center', marginRight: 8, overflow: 'hidden' },
  luxProfileAvatarText: { color: '#FFF1C7', fontSize: 23, fontWeight: '900' },
  luxProfileAvatarImage: { width: '100%', height: '100%' },
  luxProfileInfo: { flex: 1, marginRight: 8 },
  luxProfileName: { color: '#FFF0D0', fontSize: 12, fontWeight: '900' },
  luxProfileLevel: { color: '#E9C66D', fontSize: 9, marginTop: 2 },
  luxProfileProgress: { height: 5, backgroundColor: '#44304E', borderRadius: 5, marginTop: 5, overflow: 'hidden' },
  luxProfileProgressFill: { height: 5, backgroundColor: '#C05BFA', borderRadius: 5 },
  luxProfileCoin: { width: 29, height: 29, borderRadius: 15, backgroundColor: '#DDAE36', alignItems: 'center', justifyContent: 'center', marginLeft: 3, borderWidth: 1, borderColor: '#FFE7A0', marginRight: 5 },
  luxFooter: { color: '#B99FC8', fontSize: 8, textAlign: 'center', letterSpacing: 1.5, marginTop: 8 },
  container: { flex: 1, backgroundColor: BG },
  content: { padding: 18, paddingBottom: 110 },
  hero: { backgroundColor: '#17172B', borderRadius: 18, padding: 20, marginVertical: 14, borderWidth: 1, borderColor: '#7658A6' },
  heroTag: { color: '#B99AEF', fontSize: 10, fontWeight: 'bold', letterSpacing: 2, textAlign: 'center' },
  heroTitle: { color: GOLD, fontSize: 25, fontWeight: '900', textAlign: 'center', marginVertical: 12 },
  heroText: { color: WHITE, fontSize: 13, textAlign: 'center', lineHeight: 20 },
  navBar: { position: 'absolute', bottom: 0, left: 0, right: 0, minHeight: 70, backgroundColor: '#101321', borderTopWidth: 1, borderTopColor: '#7658A6', flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingHorizontal: 4, paddingBottom: 8, paddingTop: 6 },
  homeNavBar: { backgroundColor: '#100A16', borderTopColor: '#C99B4B', borderTopWidth: 1, elevation: 12 },
  homeNavIcon: { color: '#C8B7D1' },
  homeNavText: { color: '#C8B7D1' },
  homeNavSelected: { color: '#FFD66E', fontWeight: '900' },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  navIcon: { color: '#A99BBE', fontSize: 22, marginBottom: 3 },
  navText: { color: '#A99BBE', fontSize: 9, fontWeight: 'bold' },
  navActive: { color: GOLD },
  logo: { color: WHITE, fontSize: 32, fontWeight: '900', textAlign: 'center', marginTop: 16 },
  gold: { color: GOLD },
  subtitle: { color: GOLD, textAlign: 'center', fontSize: 10, letterSpacing: 2, marginVertical: 12 },
  title: { color: WHITE, fontSize: 23, fontWeight: 'bold', textAlign: 'center', marginVertical: 14 },
  description: { color: '#D5C2AF', textAlign: 'center', marginBottom: 15 },
  section: { color: GOLD, fontWeight: 'bold', fontSize: 15, marginTop: 20, marginBottom: 12 },
  fieldLabel: { color: GOLD, fontSize: 11, fontWeight: 'bold', marginTop: 12, marginLeft: 5 },
  joinOverlay: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: '#000000DD', justifyContent: 'center', padding: 20 },
  panel: { backgroundColor: PANEL, borderRadius: 16, padding: 16, marginVertical: 12, borderWidth: 1, borderColor: '#80552D' },
  goldTitle: { color: GOLD, fontWeight: 'bold', textAlign: 'center' },
  levelNumber: { color: WHITE, fontSize: 25, fontWeight: 'bold', textAlign: 'center', margin: 8 },
  progressBackground: { height: 10, backgroundColor: '#594336', borderRadius: 10, overflow: 'hidden', marginVertical: 8 },
  progressBar: { height: 10, backgroundColor: GOLD, borderRadius: 10 },
  smallText: { color: '#B9A38F', fontSize: 11, textAlign: 'center', marginVertical: 5 },
  button: { backgroundColor: '#93642F', padding: 14, borderRadius: 11, alignItems: 'center', marginVertical: 6 },
  secondary: { backgroundColor: PANEL, borderWidth: 1, borderColor: GOLD },
  buttonText: { color: WHITE, fontWeight: 'bold', fontSize: 13 },
  roomCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: PANEL, padding: 14, borderRadius: 13, marginVertical: 6, borderWidth: 1, borderColor: '#68482E', gap: 12 },
  roomIcon: { fontSize: 32 },
  roomTitle: { color: WHITE, fontWeight: 'bold', flex: 1 },
  online: { color: '#7BCB91', fontSize: 11 },
  arrow: { color: GOLD, fontSize: 28 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  back: { color: GOLD, width: 65 },
  headerTitle: { color: WHITE, fontSize: 17, fontWeight: 'bold' },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginVertical: 12 },
  filter: { padding: 9, backgroundColor: PANEL, borderRadius: 20, margin: 3 },
  activeFilter: { backgroundColor: '#93642F' },
  filterText: { color: WHITE, fontSize: 11 },
  giftGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  giftCard: { width: '48%', backgroundColor: PANEL, borderRadius: 13, padding: 12, alignItems: 'center', marginBottom: 12, borderWidth: 1, borderColor: '#80552D' },
  locked: { opacity: 0.55, borderColor: '#57483E' },
  giftIcon: { fontSize: 42, marginVertical: 8 },
  giftName: { color: WHITE, fontWeight: 'bold', textAlign: 'center', fontSize: 12 },
  price: { color: GOLD, marginTop: 6, fontWeight: 'bold' },
  unlock: { color: '#B9A38F', fontSize: 10, marginTop: 5 },
  peopleGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginVertical: 20 },
  person: { width: '30%', alignItems: 'center', backgroundColor: PANEL, padding: 12, borderRadius: 12, margin: 4 },
  avatar: { fontSize: 32 },
  personName: { color: WHITE, fontSize: 12, marginTop: 5 },
  message: { backgroundColor: PANEL, padding: 13, borderRadius: 12, marginBottom: 10 },
  messageName: { color: GOLD, fontWeight: 'bold', marginBottom: 5 },
  messageText: { color: WHITE },
  chatInput: { flexDirection: 'row', padding: 10, alignItems: 'center' },
  input: { flex: 1, backgroundColor: PANEL, borderRadius: 10, padding: 13, color: WHITE, margin: 5, borderWidth: 1, borderColor: '#68482E' },
  send: { backgroundColor: '#93642F', padding: 14, borderRadius: 10 },
  avatarLarge: { fontSize: 75, textAlign: 'center', margin: 20 },
  footer: { color: GOLD, textAlign: 'center', marginTop: 25, fontSize: 11 }
});
