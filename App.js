

import React from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  StatusBar, TouchableOpacity
} from 'react-native';

const people = [
  { name: 'Sofia', emoji: '👩🏻', online: true },
  { name: 'Marco', emoji: '🧔🏻', online: true },
  { name: 'Giulia', emoji: '👩🏼', online: true },
  { name: 'Alex', emoji: '👨🏽', online: true },
  { name: 'Anna', emoji: '👩🏽', online: true },
  { name: 'David', emoji: '👨🏻', online: false },
];

export default function App() {
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#17100F" />

      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>NAVI <Text style={styles.gold}>LIVE</Text></Text>
          <Text style={styles.subtitle}>CONNECTIONS WITHOUT LIMITS</Text>
        </View>
        <Text style={styles.profile}>👤</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.welcome}>
          <Text style={styles.small}>BENVENUTO NELLA COMMUNITY</Text>
          <Text style={styles.title}>La tua serata,</Text>
          <Text style={styles.titleGold}>le tue persone.</Text>
          <Text style={styles.description}>
            Incontra, gioca, conosci nuove persone.
          </Text>
        </View>

        <View style={styles.room}>
          <View style={styles.roomTop}>
            <View>
              <Text style={styles.roomName}>✦ THE GOLDEN ROOM</Text>
              <Text style={styles.roomInfo}>Stanza sociale · 18+</Text>
            </View>
            <Text style={styles.live}>● LIVE</Text>
          </View>

          <View style={styles.people}>
            {people.map((p, i) => (
              <View style={styles.person} key={i}>
                <View style={styles.avatar}>
                  <Text style={styles.face}>{p.emoji}</Text>
                  <View style={[
                    styles.dot,
                    { backgroundColor: p.online ? '#45D68A' : '#777' }
                  ]} />
                </View>
                <Text style={styles.personName}>{p.name}</Text>
              </View>
            ))}
          </View>

          <View style={styles.music}>
            <Text style={styles.musicIcon}>♫</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.musicTitle}>NAVI Music Lounge</Text>
              <Text style={styles.musicSub}>Atmosfera della serata</Text>
            </View>
            <Text style={styles.play}>▶</Text>
          </View>

          <View style={styles.chat}>
            <Text style={styles.chatTitle}>CHAT DELLA STANZA</Text>
            <Text style={styles.message}><Text style={styles.gold}>Sofia: </Text>Ciao a tutti! ❤️</Text>
            <Text style={styles.message}><Text style={styles.gold}>Marco: </Text>Benvenuti! 🥂</Text>
            <Text style={styles.message}><Text style={styles.gold}>Giulia: </Text>Che bella serata! ✨</Text>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.gift}>
              <Text style={styles.actionText}>🌹 Regali</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.gift}>
              <Text style={styles.actionText}>💋 Baci</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.gift}>
              <Text style={styles.actionText}>❤️ Cuori</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.enter}>
            <Text style={styles.enterText}>ENTRA NELLA STANZA →</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.section}>SCOPRI NAVI LIVE</Text>
        <View style={styles.features}>
          <Text style={styles.feature}>💬 Chat e amicizie</Text>
          <Text style={styles.feature}>🎁 Regali virtuali</Text>
          <Text style={styles.feature}>🎲 Giochi di gruppo</Text>
          <Text style={styles.feature}>💌 Messaggi privati</Text>
        </View>

        <Text style={styles.footer}>NAVI LIVE · SOLO MAGGIORENNI · 18+</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#17100F' },
  header: {
    padding: 20, paddingTop: 16, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center',
    borderBottomWidth: 1, borderColor: '#493322'
  },
  logo: { color: '#FFF1D6', fontSize: 25, fontWeight: '900', letterSpacing: 3 },
  gold: { color: '#D9AD65' },
  subtitle: { color: '#9B8061', fontSize: 8, letterSpacing: 2 },
  profile: { fontSize: 27, color: '#E8C68C' },
  welcome: { padding: 22, paddingTop: 30 },
  small: { color: '#D9AD65', fontSize: 10, letterSpacing: 2 },
  title: { color: '#FFF1DF', fontSize: 31, fontWeight: 'bold' },
  titleGold: { color: '#D9AD65', fontSize: 31, fontWeight: 'bold' },
  description: { color: '#B9A99B', marginTop: 9, fontSize: 13 },
  room: {
    marginHorizontal: 15, padding: 16, borderRadius: 19,
    backgroundColor: '#30201B', borderWidth: 1, borderColor: '#8E663A'
  },
  roomTop: { flexDirection: 'row', justifyContent: 'space-between' },
  roomName: { color: '#F3D6A4', fontWeight: 'bold', fontSize: 14 },
  roomInfo: { color: '#A99580', fontSize: 11, marginTop: 5 },
  live: { color: '#EA7770', fontSize: 10, fontWeight: 'bold' },
  people: {
    flexDirection: 'row', flexWrap: 'wrap',
    justifyContent: 'space-around', marginTop: 25, marginBottom: 20
  },
  person: { width: '30%', alignItems: 'center', marginBottom: 18 },
  avatar: {
    width: 65, height: 65, borderRadius: 33,
    backgroundColor: '#654632', justifyContent: 'center',
    alignItems: 'center', borderWidth: 2, borderColor: '#D5AA69'
  },
  face: { fontSize: 34 },
  dot: {
    position: 'absolute', width: 11, height: 11,
    borderRadius: 6, right: 0, bottom: 3,
    borderWidth: 1, borderColor: '#30201B'
  },
  personName: { color: '#F4E6D3', marginTop: 6, fontSize: 12 },
  music: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#211713', padding: 12, borderRadius: 12
  },
  musicIcon: { color: '#D9AD65', fontSize: 25, marginRight: 12 },
  musicTitle: { color: '#F4DFC0', fontWeight: 'bold', fontSize: 12 },
  musicSub: { color: '#A99580', fontSize: 10, marginTop: 3 },
  play: { color: '#D9AD65', fontSize: 20 },
  chat: { marginTop: 20, padding: 12, backgroundColor: '#251915', borderRadius: 12 },
  chatTitle: { color: '#D9AD65', fontSize: 10, marginBottom: 9, letterSpacing: 1 },
  message: { color: '#EBDCCD', fontSize: 12, marginBottom: 7 },
  actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 15 },
  gift: { backgroundColor: '#493020', padding: 11, borderRadius: 10 },
  actionText: { color: '#F5DCB5', fontSize: 11 },
  enter: {
    marginTop: 18, backgroundColor: '#C39757',
    padding: 16, borderRadius: 12, alignItems: 'center'
  },
  enterText: { color: '#21150E', fontWeight: '900', letterSpacing: 1 },
  section: { color: '#D9AD65', margin: 20, marginBottom: 12, letterSpacing: 2, fontSize: 12 },
  features: { marginHorizontal: 16, padding: 16, backgroundColor: '#281B17', borderRadius: 14 },
  feature: { color: '#EBDCCD', paddingVertical: 8, fontSize: 13 },
  footer: { color: '#806D5B', textAlign: 'center', fontSize: 9, margin: 25 }
});
