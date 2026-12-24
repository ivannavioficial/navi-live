import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, StatusBar, Alert, BackHandler
} from 'react-native';

const GOLD = '#E5BD72';
const BG = '#090B12';
const PANEL = '#171B2A';
const WHITE = '#F5F1E8';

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

  function navigate(nextPage) {
    if (nextPage === page) return;
    setHistory(prev => [...prev, page]);
    setPage(nextPage);
  }

  function goBack() {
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
  }, [page, history]);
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
     (roomFilter === 'Posti liberi' && r.participants.length < r.capacity) ||
     r.access === roomFilter)
  );

  function createRoom() {
    const cleanName = roomName.trim();
    if (!cleanName) {
      Alert.alert('Nome mancante', 'Dai un nome alla tua stanza.');
      return;
    }
    if (roomAccess === 'Privata' && roomPassword.trim().length < 4) {
      Alert.alert('Password troppo corta', 'Inserisci almeno 4 caratteri.');
      return;
    }
    const room = {
      id: String(Date.now()),
      name: cleanName,
      topic: roomTopic.trim() || 'Una nuova serata insieme',
      capacity: roomCapacity,
      access: roomAccess,
      password: roomAccess === 'Privata' ? roomPassword : '',
      owner: name,
      participants: [name]
    };
    setRooms(prev => [room, ...prev]);
    setActiveRoomId(room.id);
    setRoomName('');
    setRoomTopic('');
    setRoomCapacity(8);
    setRoomAccess('Pubblica');
    setRoomPassword('');
    setHistory([]);
    setPage('room');
  }

  function joinRoom(room) {
    if (room.participants.includes(name)) {
      setActiveRoomId(room.id);
      setHistory([]);
      setPage('room');
      return;
    }
    if (room.participants.length >= room.capacity) {
      Alert.alert('Stanza piena', 'Non ci sono più posti disponibili.');
      return;
    }
    if (room.access === 'Privata') {
      setJoinTarget(room);
      setJoinPassword('');
      return;
    }
    setRooms(prev => prev.map(r => r.id === room.id
      ? { ...r, participants: [...r.participants, name] } : r));
    setActiveRoomId(room.id);
    setHistory([]);
    setPage('room');
  }

  function confirmPrivateJoin() {
    if (!joinTarget) return;
    if (joinPassword !== joinTarget.password) {
      Alert.alert('Password errata', 'Controlla la password e riprova.');
      return;
    }
    const target = joinTarget;
    setRooms(prev => prev.map(r => r.id === target.id
      ? { ...r, participants: [...r.participants, name] } : r));
    setActiveRoomId(target.id);
    setJoinTarget(null);
    setJoinPassword('');
    setHistory([]);
    setPage('room');
  }

  function leaveRoom() {
    if (!activeRoomId) {
      setPage('rooms');
      return;
    }
    setRooms(prev => prev
      .map(r => r.id === activeRoomId
        ? { ...r, participants: r.participants.filter(p => p !== name) } : r)
      .filter(r => r.participants.length > 0));
    setActiveRoomId(null);
    setHistory([]);
    setPage('rooms');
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
      <StatusBar barStyle="light-content" backgroundColor={BG} />

      {page === 'home' && (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.logo}>NAVI <Text style={styles.gold}>LIVE</Text></Text>
          <Text style={styles.subtitle}>INCONTRI • AMICIZIE • DIVERTIMENTO</Text>
          <Text style={styles.title}>Benvenuto su NAVI Live</Text>
          <Text style={styles.description}>La tua community esclusiva 18+.</Text>

          <View style={styles.hero}>
            <Text style={styles.heroTag}>NAVI LIVE • VIP EXPERIENCE</Text>
            <Text style={styles.heroTitle}>LA NOTTE È TUA</Text>
            <Text style={styles.heroText}>Entra, incontra nuove persone e vivi la tua stanza live.</Text>
          </View>

          <LevelPanel />

          <Text style={styles.section}>STANZE LIVE</Text>
          <Text style={styles.smallText}>Scopri le stanze oppure creane una tutta tua.</Text>
          <Button title="🔎 CERCA E SCOPRI LE STANZE" onPress={() => navigate('rooms')} />
          <Button title="＋ CREA LA TUA STANZA" onPress={() => navigate('createRoom')} secondary />

          <Text style={styles.section}>LA TUA COMMUNITY</Text>
          <Button title="🎁 CATALOGO REGALI" onPress={() => navigate('gifts')} />
          <Button title="💬 CHAT" onPress={() => navigate('chat')} />
          <Button title="👥 AMICI" onPress={() => navigate('friends')} />
          <Button title="👤 PROFILO" onPress={() => navigate('profile')} />
          <Button title="ACCEDI / REGISTRATI" onPress={() => navigate('login')} secondary />
          <Text style={styles.footer}>NAVI LIVE • SOLO MAGGIORENNI 18+</Text>
        </ScrollView>
      )}

      {page === 'rooms' && (
        <ScrollView contentContainerStyle={styles.content}>
          <Header title="Esplora le stanze" />
          <Text style={styles.logo}>NAVI <Text style={styles.gold}>ROOMS</Text></Text>
          <Text style={styles.description}>Cerca una stanza e controlla i posti disponibili.</Text>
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
                <Text style={styles.online}>● {r.participants.length}/{r.capacity} persone • {r.capacity-r.participants.length} posti liberi</Text>
                <Text style={styles.smallText}>{r.access === 'Privata' ? '🔒 Privata' : '🌐 Pubblica'} • Creatore: {r.owner}</Text>
              </View>
              <Text style={styles.arrow}>›</Text>
            </TouchableOpacity>
          ))}
          <Text style={styles.smallText}>Demo locale: per condividere le stanze tra telefoni servirà il server online.</Text>
        </ScrollView>
      )}

      {page === 'createRoom' && (
        <ScrollView contentContainerStyle={styles.content}>
          <Header title="Crea una stanza" />
          <Text style={styles.logo}>NUOVA <Text style={styles.gold}>STANZA</Text></Text>
          <Text style={styles.description}>Personalizza la tua stanza live.</Text>
          <Text style={styles.fieldLabel}>NOME DELLA STANZA</Text>
          <TextInput style={styles.input} placeholder="Es. Golden Lounge" placeholderTextColor="#A99582" value={roomName} onChangeText={setRoomName} maxLength={32} />
          <Text style={styles.fieldLabel}>DESCRIZIONE</Text>
          <TextInput style={styles.input} placeholder="Di cosa parlerete?" placeholderTextColor="#A99582" value={roomTopic} onChangeText={setRoomTopic} maxLength={80} />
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
            <>
              <Text style={styles.logo}>{activeRoom.name}</Text>
              <View style={styles.hero}>
                <Text style={styles.heroTag}>NAVI LIVE • 18+ • {activeRoom.access.toUpperCase()}</Text>
                <Text style={styles.heroTitle}>{activeRoom.topic}</Text>
                <Text style={styles.heroText}>{activeRoom.participants.length} di {activeRoom.capacity} partecipanti</Text>
              </View>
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
          <Button title="MODIFICA NOME" onPress={() => Alert.alert('Profilo', 'La modifica del profilo online arriverà successivamente.')} />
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
          <Button title="ENTRA (DEMO)" onPress={() => {
            if (!email.trim() || !password.trim()) {
              Alert.alert('Attenzione', 'Inserisci email e password.');
              return;
            }
            setName(email.split('@')[0] || 'NAVI User');
            setHistory([]); setPage('home');
            Alert.alert('Benvenuto!', 'Accesso dimostrativo. Non è ancora un account online.');
          }} />
          <Text style={styles.smallText}>Registrazione reale e verifica 18+ da collegare al server.</Text>
        </ScrollView>
      )}

      {page !== 'login' && (
        <View style={styles.navBar}>
          {[
            { key: 'home', icon: '⌂', label: 'HOME' },
            { key: 'rooms', icon: '◉', label: 'LIVE' },
            { key: 'chat', icon: '✉', label: 'CHAT' },
            { key: 'gifts', icon: '♕', label: 'REGALI' },
            { key: 'profile', icon: '●', label: 'PROFILO' }
          ].map(item => (
            <TouchableOpacity
              key={item.key}
              style={styles.navItem}
              onPress={() => {
                setHistory([]);
                setPage(item.key);
              }}
            >
              <Text style={[styles.navIcon, page === item.key && styles.navActive]}>
                {item.icon}
              </Text>
              <Text style={[styles.navText, page === item.key && styles.navActive]}>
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
  container: { flex: 1, backgroundColor: BG },
  content: { padding: 18, paddingBottom: 110 },
  hero: { backgroundColor: '#17172B', borderRadius: 18, padding: 20, marginVertical: 14, borderWidth: 1, borderColor: '#7658A6' },
  heroTag: { color: '#B99AEF', fontSize: 10, fontWeight: 'bold', letterSpacing: 2, textAlign: 'center' },
  heroTitle: { color: GOLD, fontSize: 25, fontWeight: '900', textAlign: 'center', marginVertical: 12 },
  heroText: { color: WHITE, fontSize: 13, textAlign: 'center', lineHeight: 20 },
  navBar: { position: 'absolute', bottom: 0, left: 0, right: 0, minHeight: 70, backgroundColor: '#101321', borderTopWidth: 1, borderTopColor: '#7658A6', flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingHorizontal: 4, paddingBottom: 8, paddingTop: 6 },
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
