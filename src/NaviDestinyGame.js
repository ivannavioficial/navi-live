import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { NAVI_DESTINY_CARDS, NAVI_LEVEL_THRESHOLDS, NAVI_LEVEL_REWARDS, NAVI_BOTTLES } from './naviDestinyConfig';
import { getActiveDestinyRound, getDestinyRound, getMyDestinyChoice, getMyDestinyPoints, subscribeToDestinyRounds, startDestinyRound, chooseDestinyChallenge, submitDestinyChoice, expireDestinyRound } from '../lib/naviBackend';

const GOLD = '#D9B778';
const CREAM = '#F7F0E7';
const MUTED = '#C9B9B2';

export default function NaviDestinyGame({ playerName = 'NAVI Player', roomId, userId, onExit }) {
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
  const [activeRound, setActiveRound] = useState(null);
  const [serverChoice, setServerChoice] = useState(null);
  const [serverBusy, setServerBusy] = useState(false);
  const [serverError, setServerError] = useState('');
  const [serverNotice, setServerNotice] = useState('');

  const level = NAVI_LEVEL_THRESHOLDS.reduce((currentLevel, threshold, index) => points >= threshold ? index + 1 : currentLevel, 1);
  const nextThreshold = NAVI_LEVEL_THRESHOLDS[Math.min(level, NAVI_LEVEL_THRESHOLDS.length - 1)];
  const currentThreshold = NAVI_LEVEL_THRESHOLDS[level - 1] || 0;
  const progress = level >= 10 ? 100 : Math.max(0, Math.min(100, ((points - currentThreshold) / (nextThreshold - currentThreshold)) * 100));
  const reward = NAVI_LEVEL_REWARDS.find(item => item.level === level);

  useEffect(() => {
    if (!roomId || !userId) return undefined;
    let mounted = true;
    const refresh = async () => {
      try {
        const [round, totalPoints] = await Promise.all([getActiveDestinyRound(roomId), getMyDestinyPoints()]);
        if (!mounted) return;
        setPoints(totalPoints);
        setActiveRound(round || null);
        if (round) {
          if (round.status === 'choosing' && round.challenge_type) setMode(round.challenge_type);
          const mine = await getMyDestinyChoice(round.id);
          if (mounted) setServerChoice(mine?.choice || null);
        } else {
          setServerChoice(null);
        }
        setServerError('');
      } catch (error) {
        if (mounted) setServerError('Motore online non disponibile: ' + (error.message || 'controlla la migrazione Supabase.'));
      }
    };
    refresh();
    const unsubscribe = subscribeToDestinyRounds(roomId, async event => {
      const id = event?.new?.id || event?.old?.id;
      if (!id) return refresh();
      try {
        const round = await getDestinyRound(id);
        if (mounted && round) {
          setActiveRound(round);
          if (round.status === 'completed' || round.status === 'cancelled') {
            if (round.status === 'completed') {
              try { setPoints(await getMyDestinyPoints()); } catch (_) {}
            }
            setServerChoice(null);
            setMode('menu');
          } else {
            if (round.status === 'choosing' && round.challenge_type) setMode(round.challenge_type);
            const mine = await getMyDestinyChoice(round.id);
            if (mounted) setServerChoice(mine?.choice || null);
          }
        }
      } catch (_) {
        refresh();
      }
    });
    return () => { mounted = false; unsubscribe(); };
  }, [roomId, userId]);

  useEffect(() => {
    if (!activeRound || !userId || ![activeRound.player_one, activeRound.player_two].includes(userId)) return undefined;
    if (!['selecting', 'choosing'].includes(activeRound.status) || !activeRound.choice_deadline) return undefined;
    const remaining = new Date(activeRound.choice_deadline).getTime() - Date.now();
    const timer = setTimeout(async () => {
      try {
        await expireDestinyRound(activeRound.id);
        const round = await getDestinyRound(activeRound.id);
        if (round) { setActiveRound(round); setMode('menu'); setServerChoice(null); }
      } catch (_) {
        // Another selected player may already have expired the same round.
      }
    }, Math.max(0, remaining) + 250);
    return () => clearTimeout(timer);
  }, [activeRound?.id, activeRound?.status, activeRound?.choice_deadline, userId]);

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

  async function beginServerRound() {
    if (!roomId) return setServerError('Questa partita non è collegata a una stanza online.');
    setServerBusy(true); setServerError(''); setServerNotice('');
    try {
      const roundId = await startDestinyRound(roomId);
      const round = await getDestinyRound(roundId);
      setActiveRound(round);
      setServerNotice('Turno creato: i due giocatori selezionati possono scegliere la sfida.');
    } catch (error) {
      setServerError(error.message || 'Impossibile iniziare il turno.');
    } finally { setServerBusy(false); }
  }

  async function beginServerChallenge(challenge) {
    if (!activeRound || !userId || ![activeRound.player_one, activeRound.player_two].includes(userId)) {
      setServerError('Attendi: in questo turno possono scegliere soltanto i due giocatori selezionati.');
      return;
    }
    setServerBusy(true); setServerError(''); setServerNotice('');
    try {
      await chooseDestinyChallenge(activeRound.id, challenge);
      const round = await getDestinyRound(activeRound.id);
      setActiveRound(round);
      setMode(challenge);
      setServerChoice(null);
      setServerNotice('Sfida scelta. Ora entrambi i giocatori devono rispondere in privato.');
    } catch (error) { setServerError(error.message || 'Impossibile selezionare la sfida.'); }
    finally { setServerBusy(false); }
  }

  async function submitServerChoice(choice) {
    if (!activeRound || serverChoice || serverBusy) return;
    setServerBusy(true); setServerError(''); setServerNotice('');
    try {
      const result = await submitDestinyChoice(activeRound.id, choice);
      setServerChoice(choice);
      setServerNotice(result?.status === 'completed' ? 'Entrambe le risposte sono state registrate.' : 'Risposta privata registrata. Aspettiamo l’altro giocatore.');
      const round = await getDestinyRound(activeRound.id);
      setActiveRound(round);
    } catch (error) { setServerError(error.message || 'Risposta non inviata.'); }
    finally { setServerBusy(false); }
  }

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
    if (roomId && activeRound?.status === 'choosing') submitServerChoice(card.id);
    else setCardResult({ status: 'waiting' });
  }

  function chooseKiss(accepted) {
    setKissChoice(accepted);
    if (roomId && activeRound?.status === 'choosing') submitServerChoice(accepted ? 'yes' : 'no');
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
      <View style={styles.ambientGlow} />
      <View style={styles.topLine}>
        <View>
          <Text style={styles.brand}>NAVI <Text style={styles.brandLive}>DESTINY</Text></Text>
          <Text style={styles.subtitle}>IL GIOCO DELLA BOTTIGLIA</Text>
        </View>
        <TouchableOpacity onPress={onExit} style={styles.exit}><Text style={styles.exitText}>ESCI</Text></TouchableOpacity>
      </View>

      <View style={styles.lounge}>
        <View style={styles.loungeTop}>
          <View><Text style={styles.loungeEyebrow}>NAVI LIVE • 18+</Text><Text style={styles.loungeTitle}>VIP LOUNGE</Text></View>
          <View style={styles.livePill}><View style={styles.liveDot}/><Text style={styles.liveText}>{roomId ? 'ONLINE' : 'ANTEPRIMA'}</Text></View>
        </View>
        <Text style={styles.loungeSub}>Una serata speciale comincia da qui</Text>
        <View style={styles.scene}>
          <View style={styles.wallPanelLeft} />
          <View style={styles.wallPanelRight} />
          <View style={styles.sceneLights}>
            <View style={styles.sconce}><View style={styles.sconceGlow}/></View>
            <View style={styles.lightOne}/>
            <View style={styles.lightTwo}/>
            <View style={styles.sconce}><View style={styles.sconceGlow}/></View>
          </View>
          <View style={styles.sofaBack}><View style={styles.sofaSeam}/></View>
          <View style={styles.playerRow}>
            <View style={styles.player}>
              <View style={styles.avatarShadow}>
                <View style={styles.avatarRing}><View style={styles.avatar}><Text style={styles.avatarText}>{String(playerName).slice(0,1).toUpperCase()}</Text></View></View>
              </View>
              <Text style={styles.playerName} numberOfLines={1}>{playerName}</Text>
              <Text style={styles.playerMeta}>LIV. {level}</Text>
              {giftObjects.length > 0 ? <Text style={styles.avatarGifts}>{giftObjects.join(' ')}</Text> : null}
            </View>
            <View style={styles.tableCenter}>
              <View style={styles.tableHalo}/>
              <View style={styles.bottleRing}><Text style={styles.bottleIcon}>🍾</Text></View>
              <Text style={styles.tableLabel}>NAVI DESTINY</Text>
            </View>
            <View style={styles.player}>
              <View style={styles.avatarShadow}>
                <View style={[styles.avatarRing, styles.guestRing]}><View style={[styles.avatar, styles.guestAvatar]}><Text style={styles.avatarText}>N</Text></View></View>
              </View>
              <Text style={styles.playerName}>Ospite</Text>
              <Text style={styles.playerMeta}>IN ATTESA</Text>
            </View>
          </View>
          <View style={styles.tableBase}>
            <View style={styles.tableVeinOne}/>
            <View style={styles.tableVeinTwo}/>
            <View style={styles.tableShine}/>
          </View>
          <View style={styles.tableFrontEdge}/>
        </View>
        <Text style={styles.demoNote}>{roomId ? (activeRound?.status === 'choosing' ? 'Turno online attivo · risposte segrete' : activeRound?.status === 'selecting' ? 'Due giocatori selezionati · scegliete la sfida' : activeRound?.status === 'completed' ? 'Turno completato · risultato rivelato' : 'Stanza online · in attesa di un nuovo turno') : 'Anteprima locale: entra in una stanza online per giocare con altri partecipanti.'}</Text>
      </View>

      <View style={styles.pointsPanel}>
        <View style={styles.pointsTop}><View><Text style={styles.pointsLabel}>I TUOI PUNTI</Text><Text style={styles.pointsValue}>{points.toLocaleString('it-IT')}</Text></View><View style={styles.levelBadge}><Text style={styles.levelLabel}>LIVELLO {level}</Text></View></View>
        <View style={styles.progressTrack}><View style={[styles.progressFill, { width: progress + '%' }]} /></View>
        <View style={styles.progressFoot}><Text style={styles.progressText}>{level >= 10 ? 'Livello massimo raggiunto' : (nextThreshold - points) + ' punti al prossimo livello'}</Text>{reward ? <Text style={styles.rewardText}>{reward.symbol} {reward.label}</Text> : null}</View>
      </View>

      {mode === 'menu' && (
        <View style={styles.modePanel}>
          <Text style={styles.sectionTitle}>SCEGLI LA TUA SFIDA</Text>
          {roomId ? <TouchableOpacity style={styles.acceptButton} disabled={serverBusy || (activeRound && ['selecting','choosing'].includes(activeRound.status))} onPress={beginServerRound}><Text style={styles.buttonText}>{serverBusy ? 'ATTENDI...' : activeRound && ['selecting','choosing'].includes(activeRound.status) ? 'TURNO ONLINE IN CORSO' : '🎲 ESTRAI I DUE GIOCATORI'}</Text></TouchableOpacity> : null}
          {activeRound?.status === 'selecting' ? <Text style={styles.instruction}>I due giocatori selezionati devono scegliere Carte del Destino oppure Il Bacio.</Text> : null}
          {activeRound?.status === 'choosing' ? <Text style={styles.instruction}>Sfida attiva: {activeRound.challenge_type === 'kiss' ? 'IL BACIO' : 'CARTE DEL DESTINO'}. I due giocatori rispondono in segreto.</Text> : null}
          {activeRound?.status === 'completed' ? <View style={styles.result}><Text style={styles.resultTitle}>TURNO COMPLETATO</Text><Text style={styles.resultText}>{activeRound.result?.points_each || 0} punti a testa</Text><Text style={styles.resultText}>{activeRound.result?.challenge === 'kiss' ? (activeRound.result?.points_each ? 'Entrambi hanno accettato il bacio.' : 'Nessuna penalità: il bacio non è stato confermato da entrambi.') : 'Le carte sono state rivelate.'}</Text></View> : null}
          {serverNotice ? <Text style={styles.instruction}>{serverNotice}</Text> : null}
          {serverError ? <Text style={styles.errorText}>{serverError}</Text> : null}
          <TouchableOpacity style={styles.modeButton} onPress={() => roomId ? beginServerChallenge('cards') : setMode('cards')}>
            <View style={styles.modeIconWrap}><Text style={styles.modeIcon}>🃏</Text></View><View style={styles.modeCopy}><Text style={styles.modeTitle}>CARTE DEL DESTINO</Text><Text style={styles.modeSub}>Sei carte • scelta segreta • 8 secondi</Text></View><Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.modeButton} onPress={() => roomId ? beginServerChallenge('kiss') : setMode('kiss')}>
            <View style={styles.modeIconWrap}><Text style={styles.modeIcon}>💋</Text></View><View style={styles.modeCopy}><Text style={styles.modeTitle}>IL BACIO</Text><Text style={styles.modeSub}>Solo se entrambi dite sì</Text></View><Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.modeButton} onPress={() => setMode('balloons')}>
            <View style={styles.modeIconWrap}><Text style={styles.modeIcon}>🎈</Text></View><View style={styles.modeCopy}><Text style={styles.modeTitle}>SFIDA PALLONCINI</Text><Text style={styles.modeSub}>Scoppia più palloncini in 3 secondi</Text></View><Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
          <View style={styles.bottomActions}>
            <TouchableOpacity style={styles.smallAction} onPress={sendDemoGift}><Text style={styles.smallActionText}>🎁 Regalo demo</Text></TouchableOpacity>
            <TouchableOpacity style={styles.smallAction} onPress={() => setMode('music')}><Text style={styles.smallActionText}>♫ Dedica musicale</Text></TouchableOpacity>
          </View>
          <Text style={styles.bottleLabel}>BOTTIGLIA DELLA STANZA · MOLTIPLICATORE DEMO</Text>
          <View style={styles.bottleChoices}>{NAVI_BOTTLES.map(item => <TouchableOpacity key={item.id} onPress={() => setBottle(item)} style={[styles.bottleChoice, bottle.id === item.id && styles.bottleChoiceActive]}><Text style={styles.bottleChoiceText}>{item.label} x{item.multiplier}</Text></TouchableOpacity>)}</View>
          <Text style={styles.demoFoot}>I regali restano accanto all'avatar per questa permanenza nella stanza.</Text>
        </View>
      )}

      {mode === 'cards' && (
        <View style={styles.modePanel}>
          <Text style={styles.sectionTitle}>CARTE DEL DESTINO</Text>
          <Text style={styles.instruction}>Scegli in segreto una delle sei carte. La tua scelta resta privata: il risultato apparirà solo quando anche l'altro giocatore avrà scelto e il server rivelerà entrambe le carte insieme.</Text>
          <View style={styles.cardsGrid}>{NAVI_DESTINY_CARDS.map(card => <TouchableOpacity key={card.id} disabled={!!cardResult || !!serverChoice || serverBusy || (roomId && (!activeRound || activeRound.status !== 'choosing' || activeRound.challenge_type !== 'cards' || ![activeRound.player_one, activeRound.player_two].includes(userId)))} onPress={() => chooseCard(card)} style={[styles.card, selectedCard?.id === card.id && styles.cardSelected]}><Text style={styles.cardSymbol}>{card.symbol}</Text><Text style={styles.cardName}>{card.label}</Text></TouchableOpacity>)}</View>
          {(cardResult || serverChoice || activeRound?.status === 'completed') ? <View style={styles.result}><Text style={styles.resultTitle}>{activeRound?.status === 'completed' ? 'CARTE RIVELATE' : '🔒 SCELTA REGISTRATA'}</Text><Text style={styles.resultText}>{activeRound?.status === 'completed' ? `Risultato: ${activeRound.result?.points_each || 0} punti a testa.` : 'La tua carta resta privata fino alla risposta dell’altro giocatore.'}</Text></View> : null}
          <TouchableOpacity style={styles.secondaryButton} onPress={backToMenu}><Text style={styles.buttonText}>TORNA ALLE SFIDE</Text></TouchableOpacity>
        </View>
      )}

      {mode === 'kiss' && (
        <View style={styles.modePanel}>
          <Text style={styles.sectionTitle}>IL BACIO</Text><Text style={styles.bigHeart}>♡</Text>
          <Text style={styles.instruction}>La tua risposta è privata. Il bacio e i punti arrivano soltanto quando entrambi confermate.</Text>
          {(roomId ? !serverChoice : kissChoice === null) ? <View style={styles.choiceRow}><TouchableOpacity style={styles.acceptButton} disabled={serverBusy || (roomId && (!activeRound || activeRound.status !== 'choosing' || activeRound.challenge_type !== 'kiss' || ![activeRound.player_one, activeRound.player_two].includes(userId)))} onPress={() => chooseKiss(true)}><Text style={styles.buttonText}>❤️ ACCETTO</Text></TouchableOpacity><TouchableOpacity style={styles.refuseButton} disabled={serverBusy || (roomId && (!activeRound || activeRound.status !== 'choosing' || activeRound.challenge_type !== 'kiss' || ![activeRound.player_one, activeRound.player_two].includes(userId)))} onPress={() => chooseKiss(false)}><Text style={styles.buttonText}>NO, GRAZIE</Text></TouchableOpacity></View> : <View style={styles.result}><Text style={styles.resultTitle}>{serverChoice || kissChoice ? 'RISPOSTA REGISTRATA' : 'IN ATTESA'}</Text><Text style={styles.resultText}>{serverChoice ? (serverChoice === 'yes' ? 'Hai accettato. La risposta resta privata fino alla conferma dell’altra persona.' : 'Hai rifiutato. Nessuna penalità.') : kissChoice ? 'Hai risposto. Nessuna penalità in caso di rifiuto.' : 'Aspettiamo la risposta.'}</Text></View>}
          <TouchableOpacity style={styles.secondaryButton} onPress={backToMenu}><Text style={styles.buttonText}>TORNA ALLE SFIDE</Text></TouchableOpacity>
        </View>
      )}

      {mode === 'balloons' && (
        <View style={styles.modePanel}>
          <Text style={styles.sectionTitle}>SFIDA PALLONCINI</Text><Text style={styles.timer}>{balloonRunning ? seconds : balloonFinished ? 'FINE' : '3'}</Text>
          <Text style={styles.instruction}>Scoppia più palloncini possibile prima che finisca il tempo.</Text>
          {!balloonRunning && !balloonFinished ? <TouchableOpacity style={styles.acceptButton} onPress={startBalloons}><Text style={styles.buttonText}>INIZIA LA SFIDA</Text></TouchableOpacity> : null}
          {balloonRunning ? <TouchableOpacity style={styles.balloonButton} onPress={() => setBalloons(value => value + 1)}><Text style={styles.balloonEmoji}>🎈</Text><Text style={styles.buttonText}>TOCCA PER SCOPPIARE</Text></TouchableOpacity> : null}
          {balloonFinished ? <View style={styles.result}><Text style={styles.resultTitle}>HAI SCOPPIATO {balloons} PALLONCINI</Text><Text style={styles.resultText}>Il punteggio sarà confrontato con l'altro giocatore quando sarà attivo il multiplayer.</Text></View> : null}
          <TouchableOpacity style={styles.secondaryButton} onPress={backToMenu}><Text style={styles.buttonText}>TORNA ALLE SFIDE</Text></TouchableOpacity>
        </View>
      )}

      {mode === 'music' && (
        <View style={styles.modePanel}>
          <Text style={styles.sectionTitle}>DEDICA MUSICALE</Text><Text style={styles.bigHeart}>♫</Text>
          <Text style={styles.instruction}>La musica si ascolta solo quando un giocatore dedica una canzone a un altro. Catalogo con licenza e pagamento NAVICOIN da collegare.</Text>
          <View style={styles.result}><Text style={styles.resultTitle}>SOLO DEDICHE</Text><Text style={styles.resultText}>Le richieste entreranno in coda per evitare sovrapposizioni.</Text></View>
          <TouchableOpacity style={styles.secondaryButton} onPress={backToMenu}><Text style={styles.buttonText}>TORNA ALLE SFIDE</Text></TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  errorText: { color: '#FF9A91', fontSize: 11, marginTop: 8, lineHeight: 16 },
  container: { backgroundColor: '#17121B', borderRadius: 24, padding: 14, marginTop: 10, borderWidth: 1, borderColor: '#806344', overflow: 'hidden' },
  ambientGlow: { position: 'absolute', top: -90, left: '12%', width: 250, height: 190, borderRadius: 125, backgroundColor: '#65445E', opacity: 0.22 },
  topLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 13 },
  brand: { color: '#F5D99D', fontSize: 21, fontWeight: '900', letterSpacing: 1.8 },
  brandLive: { color: '#D8B1D7', fontSize: 16 },
  subtitle: { color: '#D9C9C4', fontSize: 8, letterSpacing: 1.7, marginTop: 3 },
  exit: { borderWidth: 1, borderColor: GOLD, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: '#30232F' },
  exitText: { color: GOLD, fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  lounge: { backgroundColor: '#463541', borderRadius: 19, padding: 13, borderWidth: 1, borderColor: '#A98962' },
  loungeTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  loungeEyebrow: { color: '#E8D0A0', fontSize: 8, letterSpacing: 2 },
  loungeTitle: { color: CREAM, fontSize: 19, fontWeight: '900', letterSpacing: 2, marginTop: 3 },
  loungeSub: { color: '#E1D2D1', fontSize: 9, marginTop: 4, marginBottom: 12 },
  livePill: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#30232E', borderWidth: 1, borderColor: '#9A7863', borderRadius: 14, paddingHorizontal: 9, paddingVertical: 6 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#D98978', marginRight: 5 },
  liveText: { color: '#F4D6C7', fontSize: 8, fontWeight: '900', letterSpacing: 1 },
  scene: { minHeight: 190, borderRadius: 15, backgroundColor: '#75636A', borderWidth: 1, borderColor: '#D0B58D', paddingTop: 31, paddingHorizontal: 7, overflow: 'hidden' },
  wallPanelLeft: { position: 'absolute', top: 0, bottom: 26, left: 0, width: '23%', borderRightWidth: 1, borderColor: '#B89A83', backgroundColor: '#67545F', opacity: 0.65 },
  wallPanelRight: { position: 'absolute', top: 0, bottom: 26, right: 0, width: '23%', borderLeftWidth: 1, borderColor: '#B89A83', backgroundColor: '#67545F', opacity: 0.65 },
  sceneLights: { position: 'absolute', top: 8, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-start' },
  sconce: { width: 12, height: 29, borderRadius: 6, backgroundColor: '#E9D1A5', borderWidth: 1, borderColor: '#F6E4BE', alignItems: 'center', justifyContent: 'center', opacity: 0.9 },
  sconceGlow: { width: 30, height: 45, borderRadius: 18, backgroundColor: '#F1D9A6', opacity: 0.18 },
  lightOne: { width: 95, height: 65, borderRadius: 48, backgroundColor: '#F0D8B0', opacity: 0.19 },
  lightTwo: { width: 130, height: 65, borderRadius: 65, backgroundColor: '#D8B5D2', opacity: 0.2 },
  sofaBack: { position: 'absolute', left: 20, right: 20, bottom: 24, height: 56, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: '#57404F', borderWidth: 1, borderColor: '#A88A78', opacity: 0.95 },
  sofaSeam: { position: 'absolute', left: '50%', top: 8, bottom: 5, width: 1, backgroundColor: '#987B82', opacity: 0.8 },
  playerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', zIndex: 2 },
  player: { alignItems: 'center', width: '29%', minHeight: 111 },
  avatarShadow: { borderRadius: 34, padding: 2, backgroundColor: '#3D303D', shadowColor: '#F0D5A1', shadowOpacity: 0.24, shadowRadius: 7, elevation: 3 },
  avatarRing: { width: 57, height: 57, borderRadius: 29, borderWidth: 2, borderColor: '#E2C18A', padding: 3, backgroundColor: '#765B69', alignItems: 'center', justifyContent: 'center' },
  guestRing: { borderColor: '#C9A6C9' },
  avatar: { width: 45, height: 45, borderRadius: 23, backgroundColor: '#8D7180', alignItems: 'center', justifyContent: 'center' },
  guestAvatar: { backgroundColor: '#6C7188' },
  avatarText: { color: '#FFF8F0', fontSize: 21, fontWeight: '900' },
  playerName: { color: CREAM, fontSize: 10, fontWeight: '800', marginTop: 6, maxWidth: '100%' },
  playerMeta: { color: '#F0D39C', fontSize: 7, letterSpacing: 1, marginTop: 3 },
  avatarGifts: { color: '#FFE2A4', fontSize: 13, marginTop: 3 },
  tableCenter: { width: '38%', alignItems: 'center', justifyContent: 'center', minHeight: 100 },
  tableHalo: { position: 'absolute', width: 92, height: 92, borderRadius: 46, borderWidth: 1, borderColor: '#D9BB89', opacity: 0.6, backgroundColor: '#6D5860' },
  bottleRing: { width: 68, height: 68, borderRadius: 34, borderWidth: 2, borderColor: '#E2C18A', alignItems: 'center', justifyContent: 'center', backgroundColor: '#342A35' },
  bottleIcon: { fontSize: 34 },
  tableLabel: { color: '#F0D8AD', fontSize: 7, letterSpacing: 1.6, fontWeight: '900', marginTop: 5 },
  tableBase: { height: 25, marginHorizontal: 0, marginTop: -1, borderTopLeftRadius: 95, borderTopRightRadius: 95, backgroundColor: '#D0C8C0', borderTopWidth: 3, borderColor: '#E2C18A', overflow: 'hidden' },
  tableVeinOne: { position: 'absolute', top: 8, left: 30, width: 92, height: 1, backgroundColor: '#9E9691', opacity: 0.55, transform: [{ rotate: '-8deg' }] },
  tableVeinTwo: { position: 'absolute', top: 14, right: 48, width: 74, height: 1, backgroundColor: '#A99C96', opacity: 0.45, transform: [{ rotate: '7deg' }] },
  tableShine: { height: 2, backgroundColor: '#FFF8EA', marginHorizontal: 28, opacity: 0.9 },
  tableFrontEdge: { height: 5, marginHorizontal: 13, marginTop: -1, borderBottomLeftRadius: 12, borderBottomRightRadius: 12, backgroundColor: '#A98762', borderBottomWidth: 1, borderColor: '#E7CFA7' },
  demoNote: { color: '#E5D4D5', fontSize: 8, textAlign: 'center', marginTop: 8, lineHeight: 12 },
  pointsPanel: { backgroundColor: '#29212B', borderRadius: 15, padding: 12, marginTop: 10, borderWidth: 1, borderColor: '#655064' },
  pointsTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pointsLabel: { color: '#D7C6D7', fontSize: 8, fontWeight: '900', letterSpacing: 1.5 },
  pointsValue: { color: GOLD, fontSize: 22, fontWeight: '900', marginTop: 2 },
  levelBadge: { borderWidth: 1, borderColor: '#B08B60', borderRadius: 13, paddingHorizontal: 11, paddingVertical: 7, backgroundColor: '#473448' },
  levelLabel: { color: '#F0D39C', fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  progressTrack: { height: 6, backgroundColor: '#57475A', borderRadius: 5, marginTop: 9, overflow: 'hidden' },
  progressFill: { height: 6, backgroundColor: GOLD, borderRadius: 5 },
  progressFoot: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', marginTop: 6 },
  progressText: { color: MUTED, fontSize: 8 },
  rewardText: { color: '#F1D59B', fontSize: 8, fontWeight: '800' },
  modePanel: { backgroundColor: '#241D28', borderRadius: 17, padding: 12, marginTop: 10, borderWidth: 1, borderColor: '#655064' },
  sectionTitle: { color: '#E9CC96', fontSize: 11, fontWeight: '900', textAlign: 'center', letterSpacing: 1.7, marginBottom: 10 },
  modeButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#382B3A', borderWidth: 1, borderColor: '#79624F', borderRadius: 13, padding: 10, marginVertical: 4 },
  modeIconWrap: { width: 39, height: 39, borderRadius: 12, backgroundColor: '#594457', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#947858' },
  modeIcon: { fontSize: 22 },
  modeCopy: { flex: 1, marginLeft: 10 },
  modeTitle: { color: CREAM, fontSize: 10, fontWeight: '900', letterSpacing: 0.7 },
  modeSub: { color: '#D0C0CE', fontSize: 8, marginTop: 4 },
  chevron: { color: GOLD, fontSize: 24, paddingHorizontal: 5 },
  bottomActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 9 },
  smallAction: { flex: 1, borderWidth: 1, borderColor: '#806681', borderRadius: 11, padding: 9, marginHorizontal: 3, alignItems: 'center', backgroundColor: '#302438' },
  smallActionText: { color: '#F3E2F2', fontSize: 8, fontWeight: '800' },
  bottleLabel: { color: '#D9C9D8', fontSize: 7, textAlign: 'center', letterSpacing: 1, marginTop: 12 },
  bottleChoices: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 5 },
  bottleChoice: { borderWidth: 1, borderColor: '#6C566D', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 7, margin: 3, backgroundColor: '#302638' },
  bottleChoiceActive: { backgroundColor: '#62485F', borderColor: GOLD },
  bottleChoiceText: { color: CREAM, fontSize: 8, fontWeight: '800' },
  demoFoot: { color: '#BFAFBD', fontSize: 7, textAlign: 'center', marginTop: 7 },
  instruction: { color: '#D8C8D6', fontSize: 9, lineHeight: 15, textAlign: 'center', marginBottom: 12 },
  cardsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  card: { width: '31.5%', backgroundColor: '#392C3D', borderWidth: 1, borderColor: '#9B7C58', borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginBottom: 8 },
  cardSelected: { backgroundColor: '#70556F', borderColor: '#F1D29A', borderWidth: 2 },
  cardSymbol: { fontSize: 25 },
  cardName: { color: CREAM, fontSize: 8, fontWeight: '800', marginTop: 5 },
  result: { backgroundColor: '#3A2D3C', borderRadius: 12, padding: 12, marginVertical: 8, borderWidth: 1, borderColor: GOLD },
  resultTitle: { color: '#F0D39C', fontSize: 11, fontWeight: '900', textAlign: 'center' },
  resultText: { color: CREAM, fontSize: 9, textAlign: 'center', marginTop: 5, lineHeight: 14 },
  secondaryButton: { backgroundColor: '#795D78', borderWidth: 1, borderColor: '#B38D6A', borderRadius: 11, padding: 12, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#FFF9F2', fontSize: 9, fontWeight: '900', textAlign: 'center', letterSpacing: 0.5 },
  bigHeart: { color: GOLD, fontSize: 58, textAlign: 'center', marginVertical: 6 },
  choiceRow: { flexDirection: 'row', justifyContent: 'space-between' },
  acceptButton: { flex: 1, backgroundColor: '#765C55', borderWidth: 1, borderColor: '#B99A71', borderRadius: 11, padding: 13, alignItems: 'center', margin: 4 },
  refuseButton: { flex: 1, backgroundColor: '#514354', borderWidth: 1, borderColor: '#816D83', borderRadius: 11, padding: 13, alignItems: 'center', margin: 4 },
  timer: { color: GOLD, fontSize: 42, fontWeight: '900', textAlign: 'center', marginVertical: 5 },
  balloonButton: { backgroundColor: '#654A72', borderRadius: 14, padding: 18, alignItems: 'center' },
  balloonEmoji: { fontSize: 40, marginBottom: 6 },
});
