import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { NAVI_DESTINY_CARDS, NAVI_LEVEL_THRESHOLDS, NAVI_LEVEL_REWARDS, NAVI_BOTTLES } from './naviDestinyConfig';

const GOLD = '#E9C36C';
const PURPLE = '#7E4BA2';
const PANEL = '#21172B';
const CREAM = '#FFF3D9';

export default function NaviDestinyGame({ playerName = 'NAVI Player', onExit }) {
  const [mode, setMode] = useState('menu');
  const [points, setPoints] = useState(0);
  const [selectedCard, setSelectedCard] = useState(null);
  const [cardResult, setCardResult] = useState(null);
  const [kissChoice, setKissChoice] = useState(null);
  const [seconds, setSeconds] = useState(3);
  const [balloons, setBalloons] = useState(0);
  const [balloonRunning, setBalloonRunning] = useState(false);
  const [balloonFinished, setBalloonFinished] = useState(false);
  const [bottle, setBottle] = useState(NAVI_BOTTLES[0]);
  const [giftObjects, setGiftObjects] = useState([]);

  const level = NAVI_LEVEL_THRESHOLDS.reduce((current, threshold, index) => points >= threshold ? index + 1 : current, 1);
  const nextThreshold = NAVI_LEVEL_THRESHOLDS[Math.min(level, NAVI_LEVEL_THRESHOLDS.length - 1)];
  const currentThreshold = NAVI_LEVEL_THRESHOLDS[level - 1] || 0;
  const progress = level >= 10 ? 100 : Math.max(0, Math.min(100, ((points - currentThreshold) / (nextThreshold - currentThreshold)) * 100));
  const reward = NAVI_LEVEL_REWARDS.find(item => item.level === level);

  useEffect(() => {
    if (!balloonRunning) return undefined;
    if (seconds <= 0) {
      setBalloonRunning(false);
      setBalloonFinished(true);
      return undefined;
    }
    const timer = setTimeout(() => setSeconds(value => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [balloonRunning, seconds]);

  function backToMenu() {
    setMode('menu');
    setSelectedCard(null);
    setCardResult(null);
    setKissChoice(null);
    setBalloonRunning(false);
    setBalloonFinished(false);
    setSeconds(3);
    setBalloons(0);
  }

  function chooseCard(card) {
    setSelectedCard(card);
    const other = NAVI_DESTINY_CARDS[Math.floor(Math.random() * NAVI_DESTINY_CARDS.length)];
    const matched = other.id === card.id;
    setCardResult({ other, matched });
    if (matched) setPoints(value => value + 10 * bottle.multiplier);
  }

  function chooseKiss(accepted) {
    setKissChoice(accepted);
  }

  function startBalloons() {
    setSeconds(3);
    setBalloons(0);
    setBalloonFinished(false);
    setBalloonRunning(true);
  }

  function sendDemoGift() {
    const next = ['🌹', '❤️', '💋', '👑'][giftObjects.length % 4];
    setGiftObjects(value => [...value, next]);
  }

  return (
    <View style={styles.container}>
      <View style={styles.topLine}>
        <View>
          <Text style={styles.brand}>NAVI <Text style={styles.brandLive}>DESTINY</Text></Text>
          <Text style={styles.subtitle}>IL GIOCO DELLA BOTTIGLIA</Text>
        </View>
        <TouchableOpacity onPress={onExit} style={styles.exit}><Text style={styles.exitText}>ESCI</Text></TouchableOpacity>
      </View>

      <View style={styles.lounge}>
        <Text style={styles.loungeEyebrow}>VIP LOUNGE • 18+</Text>
        <Text style={styles.loungeTitle}>La bottiglia sceglie due persone</Text>
        <View style={styles.table}>
          <View style={styles.player}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{String(playerName).slice(0,1).toUpperCase()}</Text></View>
            <Text style={styles.playerName}>{playerName}</Text>
            <Text style={styles.playerMeta}>Livello {level}</Text>
          </View>
          <View style={styles.bottleRing}><Text style={styles.bottleIcon}>🍾</Text><Text style={styles.ringLabel}>NAVI</Text></View>
          <View style={styles.player}>
            <View style={[styles.avatar, styles.guestAvatar]}><Text style={styles.avatarText}>N</Text></View>
            <Text style={styles.playerName}>NAVI Guest</Text>
            <Text style={styles.playerMeta}>Ospite demo</Text>
          </View>
        </View>
        <Text style={styles.demoNote}>Anteprima interattiva locale: l'altro giocatore non è ancora collegato online.</Text>
      </View>

      <View style={styles.pointsPanel}>
        <View style={styles.pointsTop}><Text style={styles.pointsLabel}>I TUOI PUNTI</Text><Text style={styles.pointsValue}>{points.toLocaleString('it-IT')}</Text><Text style={styles.levelLabel}>LIVELLO {level}</Text></View>
        <View style={styles.progressTrack}><View style={[styles.progressFill, { width: progress + '%' }]} /></View>
        <Text style={styles.progressText}>{level >= 10 ? 'Livello massimo raggiunto' : (nextThreshold - points) + ' punti al prossimo livello'}</Text>
        {reward ? <Text style={styles.rewardText}>Premio sbloccato: {reward.symbol} {reward.label}</Text> : null}
      </View>

      {mode === 'menu' && (
        <View style={styles.modePanel}>
          <Text style={styles.sectionTitle}>SCEGLI LA SFIDA</Text>
          <TouchableOpacity style={styles.modeButton} onPress={() => setMode('cards')}>
            <Text style={styles.modeIcon}>🃏</Text><View style={styles.modeCopy}><Text style={styles.modeTitle}>CARTE DEL DESTINO</Text><Text style={styles.modeSub}>Sei carte • scelta segreta • 8 secondi</Text></View><Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.modeButton} onPress={() => setMode('kiss')}>
            <Text style={styles.modeIcon}>💋</Text><View style={styles.modeCopy}><Text style={styles.modeTitle}>IL BACIO</Text><Text style={styles.modeSub}>Solo se entrambi dite sì</Text></View><Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.modeButton} onPress={() => setMode('balloons')}>
            <Text style={styles.modeIcon}>🎈</Text><View style={styles.modeCopy}><Text style={styles.modeTitle}>SFIDA PALLONCINI</Text><Text style={styles.modeSub}>Scoppia più palloncini in 3 secondi</Text></View><Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
          <View style={styles.bottomActions}>
            <TouchableOpacity style={styles.smallAction} onPress={sendDemoGift}><Text style={styles.smallActionText}>🎁 Regalo demo</Text></TouchableOpacity>
            <TouchableOpacity style={styles.smallAction} onPress={() => setMode('music')}><Text style={styles.smallActionText}>🎵 Dedica musicale</Text></TouchableOpacity>
          </View>
          {giftObjects.length > 0 ? <Text style={styles.giftsText}>Regali vicino al tuo avatar: {giftObjects.join('  ')}</Text> : null}
          <Text style={styles.bottleLabel}>Moltiplicatore dimostrativo: {bottle.label} x{bottle.multiplier}</Text>
          <View style={styles.bottleChoices}>{NAVI_BOTTLES.map(item => <TouchableOpacity key={item.id} onPress={() => setBottle(item)} style={[styles.bottleChoice, bottle.id === item.id && styles.bottleChoiceActive]}><Text style={styles.bottleChoiceText}>{item.label} x{item.multiplier}</Text></TouchableOpacity>)}</View>
        </View>
      )}

      {mode === 'cards' && (
        <View style={styles.modePanel}>
          <Text style={styles.sectionTitle}>CARTE DEL DESTINO</Text>
          <Text style={styles.instruction}>Scegli una carta. La scelta dell'ospite è simulata solo per questa anteprima.</Text>
          <View style={styles.cardsGrid}>{NAVI_DESTINY_CARDS.map(card => <TouchableOpacity key={card.id} disabled={!!cardResult} onPress={() => chooseCard(card)} style={[styles.card, selectedCard?.id === card.id && styles.cardSelected]}><Text style={styles.cardSymbol}>{card.symbol}</Text><Text style={styles.cardName}>{card.label}</Text></TouchableOpacity>)}</View>
          {cardResult ? <View style={styles.result}><Text style={styles.resultTitle}>{cardResult.matched ? '✨ CARTE UGUALI!' : 'CARTE DIVERSE'}</Text><Text style={styles.resultText}>Tu: {selectedCard.symbol}  •  Ospite: {cardResult.other.symbol}</Text><Text style={styles.resultText}>{cardResult.matched ? '+10 punti per te (anteprima)' : 'Nessun punto, nessuna penalità.'}</Text></View> : null}
          <TouchableOpacity style={styles.secondaryButton} onPress={backToMenu}><Text style={styles.buttonText}>TORNA ALLE SFIDE</Text></TouchableOpacity>
        </View>
      )}

      {mode === 'kiss' && (
        <View style={styles.modePanel}>
          <Text style={styles.sectionTitle}>IL BACIO</Text>
          <Text style={styles.bigHeart}>♡</Text>
          <Text style={styles.instruction}>La tua risposta è privata. Il bacio e i punti arrivano soltanto quando entrambi confermate.</Text>
          {kissChoice === null ? <View style={styles.choiceRow}><TouchableOpacity style={styles.acceptButton} onPress={() => chooseKiss(true)}><Text style={styles.buttonText}>❤️ ACCETTO</Text></TouchableOpacity><TouchableOpacity style={styles.refuseButton} onPress={() => chooseKiss(false)}><Text style={styles.buttonText}>NO, GRAZIE</Text></TouchableOpacity></View> : <View style={styles.result}><Text style={styles.resultTitle}>{kissChoice ? 'RISPOSTA REGISTRATA' : 'NESSUN PROBLEMA ❤️'}</Text><Text style={styles.resultText}>{kissChoice ? 'Hai accettato. Aspettiamo la conferma dell’altra persona.' : 'Hai rifiutato. Nessuna penalità e si continua a giocare.'}</Text></View>}
          <TouchableOpacity style={styles.secondaryButton} onPress={backToMenu}><Text style={styles.buttonText}>TORNA ALLE SFIDE</Text></TouchableOpacity>
        </View>
      )}

      {mode === 'balloons' && (
        <View style={styles.modePanel}>
          <Text style={styles.sectionTitle}>SFIDA PALLONCINI</Text>
          <Text style={styles.timer}>{balloonRunning ? seconds : balloonFinished ? 'FINE' : '3'}</Text>
          <Text style={styles.instruction}>Scoppia più palloncini possibile prima che finisca il tempo.</Text>
          {!balloonRunning && !balloonFinished ? <TouchableOpacity style={styles.acceptButton} onPress={startBalloons}><Text style={styles.buttonText}>INIZIA LA SFIDA</Text></TouchableOpacity> : null}
          {balloonRunning ? <TouchableOpacity style={styles.balloonButton} onPress={() => setBalloons(value => value + 1)}><Text style={styles.balloonEmoji}>🎈</Text><Text style={styles.buttonText}>TOCCA PER SCOPPIARE</Text></TouchableOpacity> : null}
          {balloonFinished ? <View style={styles.result}><Text style={styles.resultTitle}>HAI SCOPPIATO {balloons} PALLONCINI</Text><Text style={styles.resultText}>Il punteggio sarà confrontato con l'altro giocatore quando sarà attivo il multiplayer.</Text></View> : null}
          <TouchableOpacity style={styles.secondaryButton} onPress={backToMenu}><Text style={styles.buttonText}>TORNA ALLE SFIDE</Text></TouchableOpacity>
        </View>
      )}

      {mode === 'music' && (
        <View style={styles.modePanel}>
          <Text style={styles.sectionTitle}>DEDICA MUSICALE</Text>
          <Text style={styles.bigHeart}>♫</Text>
          <Text style={styles.instruction}>La musica si ascolta solo quando un giocatore dedica una canzone a un altro. Catalogo con licenza e pagamento NAVICOIN da collegare.</Text>
          <View style={styles.result}><Text style={styles.resultTitle}>NESSUNA MUSICA CONTINUA</Text><Text style={styles.resultText}>Le dediche entreranno in coda per evitare sovrapposizioni.</Text></View>
          <TouchableOpacity style={styles.secondaryButton} onPress={backToMenu}><Text style={styles.buttonText}>TORNA ALLE SFIDE</Text></TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: '#110D18', borderRadius: 20, padding: 14, marginTop: 10, borderWidth: 1, borderColor: '#8E663A' },
  topLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  brand: { color: '#F6D88E', fontSize: 21, fontWeight: '900', letterSpacing: 1.5 },
  brandLive: { color: '#D8A4F5', fontSize: 16 },
  subtitle: { color: '#D6C1D9', fontSize: 8, letterSpacing: 1.5, marginTop: 2 },
  exit: { borderWidth: 1, borderColor: GOLD, borderRadius: 18, paddingHorizontal: 13, paddingVertical: 7 },
  exitText: { color: GOLD, fontSize: 10, fontWeight: '900' },
  lounge: { backgroundColor: '#302033', borderRadius: 16, padding: 13, borderWidth: 1, borderColor: '#A77B4C' },
  loungeEyebrow: { color: GOLD, fontSize: 9, letterSpacing: 2, textAlign: 'center' },
  loungeTitle: { color: CREAM, fontSize: 16, fontWeight: '800', textAlign: 'center', marginVertical: 8 },
  table: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', backgroundColor: '#4B3542', borderRadius: 70, paddingVertical: 15, borderWidth: 3, borderColor: '#B58A52' },
  player: { alignItems: 'center', width: '31%' },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#8B5C9C', borderWidth: 2, borderColor: GOLD, alignItems: 'center', justifyContent: 'center' },
  guestAvatar: { backgroundColor: '#506D83' },
  avatarText: { color: '#FFF', fontSize: 21, fontWeight: '900' },
  playerName: { color: CREAM, fontSize: 10, fontWeight: '800', marginTop: 5 },
  playerMeta: { color: '#E8C77F', fontSize: 8, marginTop: 2 },
  bottleRing: { width: 76, height: 76, borderRadius: 38, borderWidth: 3, borderColor: GOLD, alignItems: 'center', justifyContent: 'center', backgroundColor: '#251A2C' },
  bottleIcon: { fontSize: 31 },
  ringLabel: { color: GOLD, fontSize: 7, fontWeight: '900', letterSpacing: 2 },
  demoNote: { color: '#D6C1D9', fontSize: 8, textAlign: 'center', marginTop: 8 },
  pointsPanel: { backgroundColor: PANEL, borderRadius: 14, padding: 12, marginTop: 10, borderWidth: 1, borderColor: '#674D72' },
  pointsTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pointsLabel: { color: '#D9C8E1', fontSize: 9, fontWeight: '800' },
  pointsValue: { color: GOLD, fontSize: 19, fontWeight: '900' },
  levelLabel: { color: '#E7B8F9', fontSize: 10, fontWeight: '900' },
  progressTrack: { height: 6, backgroundColor: '#493650', borderRadius: 5, marginTop: 8, overflow: 'hidden' },
  progressFill: { height: 6, backgroundColor: GOLD, borderRadius: 5 },
  progressText: { color: '#D3C0D8', fontSize: 8, marginTop: 5 },
  rewardText: { color: GOLD, fontSize: 9, marginTop: 5 },
  modePanel: { backgroundColor: '#1B1522', borderRadius: 15, padding: 12, marginTop: 10, borderWidth: 1, borderColor: '#60496D' },
  sectionTitle: { color: GOLD, fontSize: 12, fontWeight: '900', textAlign: 'center', letterSpacing: 1.5, marginBottom: 10 },
  modeButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#302338', borderWidth: 1, borderColor: '#8A6846', borderRadius: 12, padding: 11, marginVertical: 4 },
  modeIcon: { fontSize: 27, width: 42, textAlign: 'center' },
  modeCopy: { flex: 1, marginLeft: 8 },
  modeTitle: { color: CREAM, fontSize: 11, fontWeight: '900' },
  modeSub: { color: '#C8B6CE', fontSize: 8, marginTop: 3 },
  chevron: { color: GOLD, fontSize: 24 },
  bottomActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 9 },
  smallAction: { flex: 1, borderWidth: 1, borderColor: '#785C85', borderRadius: 10, padding: 9, marginHorizontal: 3, alignItems: 'center' },
  smallActionText: { color: '#F2D8FF', fontSize: 9, fontWeight: '800' },
  giftsText: { color: GOLD, fontSize: 9, textAlign: 'center', marginTop: 8 },
  bottleLabel: { color: '#D6C1D9', fontSize: 8, textAlign: 'center', marginTop: 11 },
  bottleChoices: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 4 },
  bottleChoice: { borderWidth: 1, borderColor: '#60496D', borderRadius: 10, padding: 7, margin: 3 },
  bottleChoiceActive: { backgroundColor: '#62466F', borderColor: GOLD },
  bottleChoiceText: { color: CREAM, fontSize: 8, fontWeight: '700' },
  instruction: { color: '#D6C1D9', fontSize: 10, lineHeight: 16, textAlign: 'center', marginBottom: 12 },
  cardsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  card: { width: '31.5%', backgroundColor: '#34243D', borderWidth: 1, borderColor: '#98734E', borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginBottom: 8 },
  cardSelected: { backgroundColor: '#674A73', borderColor: GOLD, borderWidth: 2 },
  cardSymbol: { fontSize: 25 },
  cardName: { color: CREAM, fontSize: 8, fontWeight: '800', marginTop: 5 },
  result: { backgroundColor: '#302438', borderRadius: 12, padding: 12, marginVertical: 8, borderWidth: 1, borderColor: GOLD },
  resultTitle: { color: GOLD, fontSize: 12, fontWeight: '900', textAlign: 'center' },
  resultText: { color: CREAM, fontSize: 9, textAlign: 'center', marginTop: 5, lineHeight: 14 },
  secondaryButton: { backgroundColor: PURPLE, borderRadius: 11, padding: 12, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#FFF', fontSize: 10, fontWeight: '900', textAlign: 'center' },
  bigHeart: { color: GOLD, fontSize: 58, textAlign: 'center', marginVertical: 6 },
  choiceRow: { flexDirection: 'row', justifyContent: 'space-between' },
  acceptButton: { flex: 1, backgroundColor: '#76513C', borderRadius: 11, padding: 13, alignItems: 'center', margin: 4 },
  refuseButton: { flex: 1, backgroundColor: '#514052', borderRadius: 11, padding: 13, alignItems: 'center', margin: 4 },
  timer: { color: GOLD, fontSize: 42, fontWeight: '900', textAlign: 'center', marginVertical: 5 },
  balloonButton: { backgroundColor: '#65477A', borderRadius: 14, padding: 18, alignItems: 'center' },
  balloonEmoji: { fontSize: 40, marginBottom: 6 },
});
