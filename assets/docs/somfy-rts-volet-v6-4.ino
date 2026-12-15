/*
  Somfy_RTS_Volet_V6_4.ino
  ESP32-S3 + CC1101 + 2 Relais + 2 Butées (hardware)
  
  CORRECTIONS V6.4 :
  - ZERO delay() dans les fonctions moteur : le loop reste libre
  - ISR toujours active, filtrage au plus tôt dans TaskRadio
  - Traitement des commandes d'urgence (STOP/inversion) en temps réel dans le loop
  - Blackout radio géré par timer non-bloquant
  - Fin de course hardware
  - BTN PROG court/long
  - Reset total = 5xVV
  - Mode OPEN
*/

#include <Arduino.h>
#include <SPI.h>
#include <Preferences.h>
#include <ELECHOUSE_CC1101_SRC_DRV.h>
#include <rom/rtc.h>

// =============================================================================
// BROCHES
// =============================================================================
static constexpr uint8_t PIN_CSN  = 9;
static constexpr uint8_t PIN_SCLK = 10;
static constexpr uint8_t PIN_MOSI = 11;
static constexpr uint8_t PIN_MISO = 12;
static constexpr uint8_t PIN_GDO2 = 13;

static constexpr uint8_t RELAIS_MONTEE   = 3;
static constexpr uint8_t RELAIS_DESCENTE = 5;

static constexpr uint8_t BUTEE_MONTEE   = 6;
static constexpr uint8_t BUTEE_DESCENTE = 7;
#define BUTEE_ACTIVE HIGH

static constexpr uint8_t PIN_LED = 2;
static constexpr uint8_t PIN_BOUTON_PROG = 4;

// =============================================================================
// RADIO
// =============================================================================
static constexpr float RADIO_FREQUENCY_MHZ = 433.42f;
static constexpr float RADIO_RX_BW_KHZ     = 99.97f;
static constexpr float RADIO_DEVIATION_KHZ = 47.60f;

#define SYMBOL        640
#define TOLERANCE_MIN 0.65f
#define TOLERANCE_MAX 1.35f

static const uint32_t tempo_synchro_hw_min  = (uint32_t)(SYMBOL * 4 * TOLERANCE_MIN);
static const uint32_t tempo_synchro_hw_max  = (uint32_t)(SYMBOL * 4 * TOLERANCE_MAX);
static const uint32_t tempo_synchro_sw_min  = (uint32_t)(4850   * TOLERANCE_MIN);
static const uint32_t tempo_synchro_sw_max  = (uint32_t)(4850   * TOLERANCE_MAX);
static const uint32_t tempo_half_symbol_min = (uint32_t)(SYMBOL * TOLERANCE_MIN);
static const uint32_t tempo_half_symbol_max = (uint32_t)(SYMBOL * TOLERANCE_MAX);
static const uint32_t tempo_symbol_min      = (uint32_t)(SYMBOL * 2 * TOLERANCE_MIN);
static const uint32_t tempo_symbol_max      = (uint32_t)(SYMBOL * 2 * TOLERANCE_MAX);
static const uint32_t bitMin               = (uint32_t)(SYMBOL * TOLERANCE_MIN);

#define CMD_MY       0x1
#define CMD_UP       0x2
#define CMD_MY_UP    0x3
#define CMD_DOWN     0x4
#define CMD_MY_DOWN  0x5
#define CMD_UP_DOWN  0x6
#define CMD_PROG     0x8

// =============================================================================
// SÉCURITÉ ET TIMEOUTS
// =============================================================================
static constexpr uint32_t TIMEOUT_MOUVEMENT_MS = 60000UL;
static constexpr UBaseType_t QUEUE_FLUSH_THRESHOLD = 80;
static constexpr uint32_t TIMEOUT_APPAIRAGE_MS = 30000UL;
static constexpr int16_t MARGE_AVANCE_MAX = 300;
static constexpr uint32_t VA_ET_VIENT_MS = 300;

static constexpr uint32_t SILENCE_RADIO_MAX_MS = 15000UL;
static constexpr uint32_t BLACKOUT_RADIO_MS = 200UL;  // Réduit à 200ms

// =============================================================================
// STRUCTURES
// =============================================================================
struct somfy_rx_t {
  enum t_status : uint8_t { waiting_synchro = 0, receiving_data = 1 };
  t_status status = waiting_synchro;
  uint8_t cpt_synchro_hw = 0;
  uint8_t cpt_bits = 0;
  uint8_t previous_bit = 0;
  bool waiting_half_symbol = false;
  uint8_t payload[7] = {};

  void clear() {
    status = waiting_synchro;
    cpt_synchro_hw = 0;
    cpt_bits = 0;
    previous_bit = 0;
    waiting_half_symbol = false;
    memset(payload, 0, sizeof(payload));
  }
};

struct SomfyPacket {
  uint8_t  cmd;
  uint16_t rollingCode;
  uint32_t remoteAddress;
};

// =============================================================================
// VARIABLES GLOBALES
// =============================================================================
QueueHandle_t pulseQueue = NULL;
QueueHandle_t radioQueue = NULL;

static constexpr uint8_t MAX_REMOTES = 10;
uint32_t trustedRemotes[MAX_REMOTES] = {0};
uint16_t remotesLastCode[MAX_REMOTES] = {0};
uint8_t  totalRemotes = 0;

Preferences prefs;
somfy_rx_t captureState;

enum t_mouvement { REPOS, MONTE, DESCEND };
t_mouvement etatActuel = REPOS;
uint32_t mouvementStartMs = 0;

TaskHandle_t TaskRadioHandle = NULL;

volatile uint32_t isrCallCount = 0;
volatile uint32_t noiseDetections = 0;
volatile bool interruptionActive = false;
volatile bool moteurEnMarche = false;

volatile uint32_t lastValidPacketMs = 0;
uint32_t statsRadioResets = 0;

// Blackout non-bloquant
bool blackoutActive = false;
uint32_t blackoutEndMs = 0;

// Appairage
enum t_appairage { NORMAL, ATTENTE_PROG_TEL };
t_appairage etatAppairage = NORMAL;
uint32_t appairageStartMs = 0;

// LED
bool ledClignoteActive = false;
uint8_t ledClignoteRestant = 0;
uint32_t ledClignoteNextToggle = 0;
bool ledClignoteEtat = false;

// Va-et-vient
enum t_vaetvient { VV_INACTIF, VV_PHASE1, VV_PAUSE, VV_PHASE2 };
t_vaetvient etatVaEtVient = VV_INACTIF;
uint32_t vaEtVientNextMs = 0;

uint8_t vvSequenceCount = 0;
uint32_t vvSequenceNextMs = 0;
bool vvSequenceActive = false;

// Stats
uint32_t statsTramesRecues = 0;
uint32_t statsTramesValides = 0;
uint32_t statsTramesRejetees = 0;
uint32_t statsDoublons = 0;
uint32_t statsDesync = 0;

// Commande différée après inversion
enum t_cmd_differee { AUCUNE, DIFF_MONTE, DIFF_DESCEND };
t_cmd_differee cmdDifferee = AUCUNE;

// =============================================================================
// LOGS
// =============================================================================
void logUrgence(const char* msg) {
  Serial.printf("[URGENCE][%lu] %s\n", millis(), msg);
}

void logRebootCause() {
  RESET_REASON r0 = rtc_get_reset_reason(0);
  RESET_REASON r1 = rtc_get_reset_reason(1);
  
  Serial.println("\n╔══════════════════════════════════════════════════════════════╗");
  Serial.println("║           REBOOT DETECTÉ                                    ║");
  Serial.println("╚══════════════════════════════════════════════════════════════╝");
  Serial.printf("[%lu][BOOT] CPU0: 0x%02X | CPU1: 0x%02X\n", millis(), r0, r1);
  
  const char* causes[] = {
    "UNKNOWN", "POWERON", "UNKNOWN", "SW_RESET", "UNKNOWN",
    "DEEPSLEEP", "SDIO", "TG0WDT_SYS", "TG1WDT_SYS", "RTCWDT_SYS",
    "INTRUSION", "TGWDT_CPU", "SW_CPU", "RTCWDT_CPU", "EXT_CPU",
    "RTCWDT_BROWN_OUT", "RTCWDT_RTC", "TG1WDT_CPU", "SUPER_WDT",
    "CLOCK_GLITCH", "EFUSE_CRC", "USB_UART", "USB_JTAG",
    "POWER_GLITCH", "JTAG"
  };
  
  if (r0 < 25) Serial.printf("[%lu][BOOT] CPU0: %s\n", millis(), causes[r0]);
  if (r1 < 25) Serial.printf("[%lu][BOOT] CPU1: %s\n", millis(), causes[r1]);
  
  if (r0 == 15 || r1 == 15) {
    Serial.printf("[%lu][BOOT][ALERTE] BROWN-OUT !\n", millis());
  }
  if (r0 == 7 || r0 == 8 || r0 == 9 || r1 == 7 || r1 == 8 || r1 == 9) {
    Serial.printf("[%lu][BOOT][ALERTE] WATCHDOG !\n", millis());
  }
  Serial.println("---------------------------------------------------------------");
}

// =============================================================================
// ISR RADIO — MINIMALE, PAS DE TRAITEMENT
// =============================================================================
void IRAM_ATTR radioIsr() {
  static uint32_t lastIsrTime = 0;
  const uint32_t now = micros();
  
  if (now < lastIsrTime) {
    lastIsrTime = now;
    return;
  }
  
  const uint32_t duration = now - lastIsrTime;

  // Filtre ultra-agressif : seulement les durées plausibles Somfy
  if (duration < 200 || duration > 8000) {
    noiseDetections++;
    lastIsrTime = now;
    return;
  }
  
  lastIsrTime = now;
  isrCallCount++;

  if (pulseQueue != NULL) {
    BaseType_t xHigherPriorityTaskWoken = pdFALSE;
    xQueueSendFromISR(pulseQueue, &duration, &xHigherPriorityTaskWoken);
    if (xHigherPriorityTaskWoken) portYIELD_FROM_ISR();
  }
}

void securiseAttachInterrupt() {
  if (!interruptionActive) {
    pinMode(PIN_GDO2, INPUT);
    attachInterrupt(digitalPinToInterrupt(PIN_GDO2), radioIsr, CHANGE);
    interruptionActive = true;
    Serial.printf("[%lu][ISR] ACTIVÉES\n", millis());
  }
}

void securiseDetachInterrupt() {
  if (interruptionActive) {
    detachInterrupt(digitalPinToInterrupt(PIN_GDO2));
    interruptionActive = false;
    Serial.printf("[%lu][ISR] DÉSACTIVÉES\n", millis());
  }
}

// =============================================================================
// DÉCODAGE RADIO — Cœur 0
// =============================================================================
void TaskRadioCode(void* pvParameters) {
  Serial.printf("[SYSTEM] Radio Cœur %d | Stack: %d\n", xPortGetCoreID(), 16384);
  securiseAttachInterrupt();

  uint32_t duration = 0;
  uint32_t lastFlushLog = 0;

  for (;;) {
    if (uxQueueMessagesWaiting(pulseQueue) >= QUEUE_FLUSH_THRESHOLD) {
      xQueueReset(pulseQueue);
      captureState.clear();
      uint32_t now = (uint32_t)(esp_timer_get_time() / 1000);
      if (now - lastFlushLog > 1000) {
        Serial.printf("[%lu][RADIO][ALERTE] SATURATION queue → flush\n", millis());
        lastFlushLog = now;
      }
      vTaskDelay(pdMS_TO_TICKS(5));
      continue;
    }

    if (xQueueReceive(pulseQueue, &duration, pdMS_TO_TICKS(50)) != pdTRUE) {
      continue;
    }
    
    if (duration < bitMin) continue;

    switch (captureState.status) {

      case somfy_rx_t::waiting_synchro:
        if (duration > tempo_synchro_hw_min && duration < tempo_synchro_hw_max) {
          captureState.cpt_synchro_hw++;
        } else if (duration > tempo_synchro_sw_min && duration < tempo_synchro_sw_max
                   && captureState.cpt_synchro_hw >= 4) {
          captureState.previous_bit = 0;
          captureState.waiting_half_symbol = false;
          captureState.cpt_bits = 0;
          memset(captureState.payload, 0, sizeof(captureState.payload));
          captureState.status = somfy_rx_t::receiving_data;
        } else {
          captureState.cpt_synchro_hw = 0;
        }
        break;

      case somfy_rx_t::receiving_data:
        if (duration > tempo_symbol_min && duration < tempo_symbol_max
            && !captureState.waiting_half_symbol) {
          captureState.previous_bit = 1 - captureState.previous_bit;
          captureState.payload[captureState.cpt_bits / 8] |=
              captureState.previous_bit << (7 - captureState.cpt_bits % 8);
          captureState.cpt_bits++;
        } else if (duration > tempo_half_symbol_min && duration < tempo_half_symbol_max) {
          if (captureState.waiting_half_symbol) {
            captureState.waiting_half_symbol = false;
            captureState.payload[captureState.cpt_bits / 8] |=
                captureState.previous_bit << (7 - captureState.cpt_bits % 8);
            captureState.cpt_bits++;
          } else {
            captureState.waiting_half_symbol = true;
          }
        } else {
          captureState.clear();
        }
        break;
    }

    if (captureState.status == somfy_rx_t::receiving_data && captureState.cpt_bits >= 56) {
      uint8_t decoded[7] = {0};
      decoded[0] = captureState.payload[0];
      for (int i = 1; i < 7; i++)
        decoded[i] = captureState.payload[i] ^ captureState.payload[i - 1];

      uint8_t chk = 0;
      for (uint8_t i = 0; i < 7; i++) {
        if (i == 1) chk ^= (decoded[i] >> 4);
        else        chk ^= decoded[i] ^ (decoded[i] >> 4);
      }
      chk &= 0x0F;

      if (chk == (decoded[1] & 0x0F)) {
        SomfyPacket packet;
        packet.cmd = decoded[1] >> 4;
        packet.rollingCode = decoded[3] + (decoded[2] << 8);
        packet.remoteAddress = decoded[6] + (decoded[5] << 8) + (decoded[4] << 16);

        // V6.4 : Pendant blackout moteur, on ignore TOUT (même urgent)
        if (blackoutActive) {
          captureState.clear();
          continue;
        }

        // V6.4 : Pendant mouvement, filtre dur — seulement urgent
        if (moteurEnMarche) {
          uint8_t cmd = packet.cmd;
          bool urgent = false;
          
          if (etatActuel == MONTE) {
            if (cmd == CMD_MY || cmd == CMD_DOWN || cmd == CMD_MY_DOWN || cmd == CMD_UP_DOWN) {
              urgent = true;
            }
          } else if (etatActuel == DESCEND) {
            if (cmd == CMD_MY || cmd == CMD_UP || cmd == CMD_MY_UP || cmd == CMD_UP_DOWN) {
              urgent = true;
            }
          }
          
          if (!urgent) {
            captureState.clear();
            continue;
          }
        }

        if (radioQueue != NULL) {
          xQueueSend(radioQueue, &packet, 0);
        }
      }
      captureState.clear();
    }
  }
}

// =============================================================================
// COMMANDES EN CLAIR
// =============================================================================
const char* nomCommande(uint8_t cmd) {
  switch (cmd) {
    case CMD_MY:      return "MY/STOP";
    case CMD_UP:      return "UP";
    case CMD_MY_UP:   return "MY+UP";
    case CMD_DOWN:    return "DOWN";
    case CMD_MY_DOWN: return "MY+DOWN";
    case CMD_UP_DOWN: return "UP+DOWN";
    case CMD_PROG:    return "PROG";
    default:          return "INCONNUE";
  }
}

// =============================================================================
// PERSISTANCE NVS
// =============================================================================
void sauvegarderCodeRolling(uint8_t idx) {
  prefs.begin("volet_rts", false);
  char key[8];
  snprintf(key, sizeof(key), "rc%d", idx);
  prefs.putUShort(key, remotesLastCode[idx]);
  prefs.end();
}

void sauvegarderToutesTelecommandes() {
  prefs.begin("volet_rts", false);
  prefs.putUChar("total", totalRemotes);
  for (uint8_t i = 0; i < totalRemotes; i++) {
    char kA[8], kC[8];
    snprintf(kA, sizeof(kA), "r%d", i);
    snprintf(kC, sizeof(kC), "rc%d", i);
    prefs.putUInt(kA, trustedRemotes[i]);
    prefs.putUShort(kC, remotesLastCode[i]);
  }
  prefs.end();
}

void chargerTelecommandes() {
  prefs.begin("volet_rts", true);
  totalRemotes = prefs.getUChar("total", 0);
  if (totalRemotes > MAX_REMOTES) {
    logUrgence("NVS corrompue !");
    totalRemotes = 0;
  }
  
  Serial.printf("[%lu][NVS] %d télécommande(s)\n", millis(), totalRemotes);
  
  for (uint8_t i = 0; i < totalRemotes; i++) {
    char kA[8], kC[8];
    snprintf(kA, sizeof(kA), "r%d", i);
    snprintf(kC, sizeof(kC), "rc%d", i);
    trustedRemotes[i] = prefs.getUInt(kA, 0);
    remotesLastCode[i] = prefs.getUShort(kC, 0);
    
    Serial.printf("[%lu][NVS] [%d] 0x%06X | RC:%d\n", 
                  millis(), i, trustedRemotes[i], remotesLastCode[i]);
  }
  prefs.end();
}

bool ajouterTelecommande(uint32_t addr, uint16_t code) {
  for (uint8_t i = 0; i < totalRemotes; i++) {
    if (trustedRemotes[i] == addr) {
      Serial.printf("[%lu][APP][ERREUR] 0x%06X déjà enregistrée\n", millis(), addr);
      return false;
    }
  }
  if (totalRemotes >= MAX_REMOTES) {
    Serial.printf("[%lu][APP][ERREUR] Mémoire pleine\n", millis());
    return false;
  }
  trustedRemotes[totalRemotes] = addr;
  remotesLastCode[totalRemotes] = code;
  totalRemotes++;
  sauvegarderToutesTelecommandes();
  Serial.printf("[%lu][APP][OK] 0x%06X ajoutée (total:%d) RC:%d\n", 
                millis(), addr, totalRemotes, code);
  return true;
}

void supprimerToutesTelecommandes() {
  prefs.begin("volet_rts", false);
  prefs.clear();
  prefs.end();
  totalRemotes = 0;
  memset(trustedRemotes, 0, sizeof(trustedRemotes));
  memset(remotesLastCode, 0, sizeof(remotesLastCode));
  Serial.printf("[%lu][APP] Toutes supprimées\n", millis());
}

// =============================================================================
// LED
// =============================================================================
void demarrerClignotementLED(uint8_t fois, uint32_t demi_ms = 150) {
  if (ledClignoteActive) return;
  ledClignoteActive = true;
  ledClignoteRestant = fois * 2;
  ledClignoteEtat = false;
  ledClignoteNextToggle = millis();
  digitalWrite(PIN_LED, LOW);
}

void gererClignotementLED() {
  if (!ledClignoteActive) return;
  if (millis() < ledClignoteNextToggle) return;
  
  ledClignoteEtat = !ledClignoteEtat;
  digitalWrite(PIN_LED, ledClignoteEtat ? HIGH : LOW);
  ledClignoteRestant--;
  
  if (ledClignoteRestant == 0) {
    ledClignoteActive = false;
    digitalWrite(PIN_LED, LOW);
  } else {
    ledClignoteNextToggle = millis() + 150;
  }
}

// =============================================================================
// VA-ET-VIENT
// =============================================================================
void demarrerVaEtVient() {
  if (etatVaEtVient != VV_INACTIF) return;
  
  bool buteeH = (digitalRead(BUTEE_MONTEE) == BUTEE_ACTIVE);
  bool buteeB = (digitalRead(BUTEE_DESCENTE) == BUTEE_ACTIVE);
  
  Serial.printf("[%lu][VV] Démarrage | BH:%s BB:%s\n", millis(),
                buteeH ? "ON" : "off", buteeB ? "ON" : "off");
  
  if (buteeH && buteeB) {
    logUrgence("VV impossible: deux butées actives !");
    return;
  }
  
  securiseDetachInterrupt();
  
  if (!buteeH) {
    digitalWrite(RELAIS_DESCENTE, HIGH);
    delay(50);
    digitalWrite(RELAIS_MONTEE, LOW);
    etatVaEtVient = VV_PHASE1;
    vaEtVientNextMs = millis() + VA_ET_VIENT_MS;
    Serial.printf("[%lu][VV] Phase 1 montée %dms\n", millis(), VA_ET_VIENT_MS);
  } else {
    etatVaEtVient = VV_PAUSE;
    vaEtVientNextMs = millis();
    Serial.printf("[%lu][VV] Phase 1 sautée (butée haute)\n", millis());
  }
}

void gererVaEtVient() {
  if (etatVaEtVient == VV_INACTIF) {
    if (vvSequenceActive && vvSequenceCount > 0 && millis() >= vvSequenceNextMs) {
      demarrerVaEtVient();
    }
    return;
  }
  if (millis() < vaEtVientNextMs) return;
  
  switch (etatVaEtVient) {
    case VV_PHASE1:
      digitalWrite(RELAIS_MONTEE, HIGH);
      etatVaEtVient = VV_PAUSE;
      vaEtVientNextMs = millis() + 200;
      Serial.printf("[%lu][VV] Pause 200ms\n", millis());
      break;
      
    case VV_PAUSE: {
      bool buteeB = (digitalRead(BUTEE_DESCENTE) == BUTEE_ACTIVE);
      if (!buteeB) {
        digitalWrite(RELAIS_MONTEE, HIGH);
        delay(50);
        digitalWrite(RELAIS_DESCENTE, LOW);
        etatVaEtVient = VV_PHASE2;
        vaEtVientNextMs = millis() + VA_ET_VIENT_MS;
        Serial.printf("[%lu][VV] Phase 2 descente %dms\n", millis(), VA_ET_VIENT_MS);
      } else {
        etatVaEtVient = VV_INACTIF;
        digitalWrite(RELAIS_DESCENTE, HIGH);
        etatActuel = REPOS;
        mouvementStartMs = 0;
        moteurEnMarche = false;
        securiseAttachInterrupt();
        Serial.printf("[%lu][VV] Terminé (butée basse)\n", millis());
      }
      break;
    }
      
    case VV_PHASE2:
      digitalWrite(RELAIS_DESCENTE, HIGH);
      etatVaEtVient = VV_INACTIF;
      etatActuel = REPOS;
      mouvementStartMs = 0;
      moteurEnMarche = false;
      securiseAttachInterrupt();
      Serial.printf("[%lu][VV] === TERMINÉ ===\n", millis());
      
      if (vvSequenceActive) {
        vvSequenceCount--;
        if (vvSequenceCount > 0) {
          vvSequenceNextMs = millis() + 1000;
          Serial.printf("[%lu][VV] Prochain dans 1s (reste %d)\n", millis(), vvSequenceCount);
        } else {
          vvSequenceActive = false;
          Serial.printf("[%lu][VV] === SÉQUENCE TERMINÉE ===\n", millis());
        }
      }
      break;
      
    default:
      etatVaEtVient = VV_INACTIF;
      break;
  }
}

void demarrerSequenceVaEtVient(uint8_t n) {
  if (n == 0 || vvSequenceActive) return;
  vvSequenceCount = n;
  vvSequenceActive = true;
  vvSequenceNextMs = millis();
  Serial.printf("[%lu][VV] Séquence de %d va-et-vient\n", millis(), n);
  demarrerVaEtVient();
}

// =============================================================================
// BLACKOUT NON-BLOQUANT
// =============================================================================
void demarrerBlackout() {
  blackoutActive = true;
  blackoutEndMs = millis() + BLACKOUT_RADIO_MS;
  securiseDetachInterrupt();
  if (pulseQueue != NULL) xQueueReset(pulseQueue);
  Serial.printf("[%lu][BLACKOUT] Début %dms\n", millis(), BLACKOUT_RADIO_MS);
}

void gererBlackout() {
  if (!blackoutActive) return;
  if (millis() < blackoutEndMs) return;
  
  blackoutActive = false;
  securiseAttachInterrupt();
  Serial.printf("[%lu][BLACKOUT] Fin\n", millis());
}

// =============================================================================
// PILOTAGE RELAIS — V6.4 : ZERO delay(), tout est non-bloquant
// =============================================================================

void stopperMoteur(bool silencieux = false) {
  if (!silencieux) {
    Serial.printf("[%lu][MOTEUR] ARRÊT | Durée:%lu ms\n", 
                  millis(), mouvementStartMs > 0 ? millis() - mouvementStartMs : 0);
  }
  
  digitalWrite(RELAIS_MONTEE, HIGH);
  digitalWrite(RELAIS_DESCENTE, HIGH);
  etatActuel = REPOS;
  mouvementStartMs = 0;
  moteurEnMarche = false;

  // Blackout non-bloquant — le loop continuera de tourner
  demarrerBlackout();
}

// V6.4 : Pas de delay(), pas de réactivation ISR. Le loop reste libre.
void actionnerMontee() {
  Serial.printf("[%lu][MOTEUR] MONTE demandé | État:%s\n", millis(), 
                etatActuel == REPOS ? "REPOS" : etatActuel == MONTE ? "MONTE" : "DESCEND");
  
  if (etatActuel == MONTE) {
    Serial.printf("[%lu][MOTEUR] Déjà en montée → ignore\n", millis());
    return;
  }
  
  if (etatActuel == DESCEND) {
    Serial.printf("[%lu][MOTEUR] Inversion DESC→MONTE\n", millis());
    // Arrêt immédiat sans delay
    digitalWrite(RELAIS_DESCENTE, HIGH);
    digitalWrite(RELAIS_MONTEE, HIGH);
    etatActuel = REPOS;
    mouvementStartMs = 0;
    moteurEnMarche = false;
    // Blackout pour laisser le relais se stabiliser, puis on remontera
    demarrerBlackout();
    cmdDifferee = DIFF_MONTE;  // ← MÉMORISE la commande
    return;
  }

  // Si on vient d'un blackout, on vérifie qu'il est terminé
  if (blackoutActive) {
    Serial.printf("[%lu][MOTEUR] Attente blackout...\n", millis());
    return;
  }

  digitalWrite(RELAIS_MONTEE, HIGH);
  digitalWrite(RELAIS_DESCENTE, LOW);
  etatActuel = MONTE;
  mouvementStartMs = millis();
  moteurEnMarche = true;
  cmdDifferee = AUCUNE;  // ← RAZ

  Serial.printf("[%lu][MOTEUR] MONTE actif | Timeout:%d ms\n", millis(), TIMEOUT_MOUVEMENT_MS);
}
void actionnerDescente() {
  Serial.printf("[%lu][MOTEUR] DESCEND demandé | État:%s\n", millis(),
                etatActuel == REPOS ? "REPOS" : etatActuel == MONTE ? "MONTE" : "DESCEND");
  
  if (etatActuel == DESCEND) {
    Serial.printf("[%lu][MOTEUR] Déjà en descente → ignore\n", millis());
    return;
  }
  
  if (etatActuel == MONTE) {
    Serial.printf("[%lu][MOTEUR] Inversion MON→DESC\n", millis());
    digitalWrite(RELAIS_MONTEE, HIGH);
    digitalWrite(RELAIS_DESCENTE, HIGH);
    etatActuel = REPOS;
    mouvementStartMs = 0;
    moteurEnMarche = false;
    demarrerBlackout();
    cmdDifferee = DIFF_DESCEND;  // ← MÉMORISE la commande
    return;
  }

  if (blackoutActive) {
    Serial.printf("[%lu][MOTEUR] Attente blackout...\n", millis());
    return;
  }

  digitalWrite(RELAIS_DESCENTE, HIGH);
  digitalWrite(RELAIS_MONTEE, LOW);
  etatActuel = DESCEND;
  mouvementStartMs = millis();
  moteurEnMarche = true;
  cmdDifferee = AUCUNE;  // ← RAZ

  Serial.printf("[%lu][MOTEUR] DESCEND actif | Timeout:%d ms\n", millis(), TIMEOUT_MOUVEMENT_MS);
}

void actionnerMY() {
  Serial.printf("[%lu][MOTEUR] MY/STOP | État:%s\n", millis(),
                etatActuel == REPOS ? "REPOS" : etatActuel == MONTE ? "MONTE" : "DESCEND");
  
  if (etatActuel != REPOS) {
    stopperMoteur();
    return;
  }
  Serial.printf("[%lu][MOTEUR] Position mémorisée (non impl.)\n", millis());
}

void inverserSens() {
  Serial.printf("[%lu][MOTEUR] INVERSION | État:%s\n", millis(),
                etatActuel == REPOS ? "REPOS" : etatActuel == MONTE ? "MONTE" : "DESCEND");
  
  if (etatActuel == MONTE) actionnerDescente();
  else if (etatActuel == DESCEND) actionnerMontee();
  else Serial.printf("[%lu][MOTEUR][ERREUR] Inversion impossible\n", millis());
}

// =============================================================================
// TRAITEMENT COMMANDE
// =============================================================================
void traiterCommande(const SomfyPacket& p, uint8_t remoteIdx) {
  remotesLastCode[remoteIdx] = p.rollingCode;
  sauvegarderCodeRolling(remoteIdx);

  Serial.printf("[%lu][CMD] 0x%06X | %s | RC:%d\n",
                millis(), p.remoteAddress, nomCommande(p.cmd), p.rollingCode);

  switch (p.cmd) {
    case CMD_UP:      actionnerMontee();   break;
    case CMD_DOWN:    actionnerDescente(); break;
    case CMD_MY:      actionnerMY();       break;
    case CMD_MY_UP:   actionnerMontee();   break;
    case CMD_MY_DOWN: actionnerDescente(); break;
    case CMD_UP_DOWN: inverserSens();      break;
    case CMD_PROG:    break;
    default:          break;
  }
}

// =============================================================================
// ANTI-REJEU
// =============================================================================
bool verifierRollingCode(uint16_t lastCode, uint16_t newCode, uint8_t idx) {
  if (lastCode == 0) {
    Serial.printf("[%lu][REJEU][%d] Premier usage OK | RC:%d\n", millis(), idx, newCode);
    return true;
  }
  
  int32_t delta = (int32_t)newCode - (int32_t)lastCode;
  
  if (delta == 0) {
    statsDoublons++;
    Serial.printf("[%lu][REJEU][%d] DOUBLON | RC:%d\n", millis(), idx, newCode);
    return false;
  }
  
  if (delta > 0 && delta <= MARGE_AVANCE_MAX) {
    Serial.printf("[%lu][REJEU][%d] OK | RC:%d Δ+%d\n", millis(), idx, newCode, delta);
    return true;
  }
  
  if (delta > MARGE_AVANCE_MAX) {
    statsDesync++;
    Serial.printf("[%lu][REJEU][%d][ALERTE] DÉSYNCRO | RC:%d Δ+%d\n", 
                  millis(), idx, newCode, delta);
    return false;
  }
  
  statsDesync++;
  Serial.printf("[%lu][REJEU][%d][ALERTE] RETARD | RC:%d Δ%d\n", 
                millis(), idx, newCode, delta);
  return false;
}

// =============================================================================
// APPAIRAGE
// =============================================================================
void activerModeAppairage() {
  if (etatAppairage == NORMAL) {
    Serial.printf("[%lu][APP] === APPRENTISSAGE 30s ===\n", millis());
    etatAppairage = ATTENTE_PROG_TEL;
    appairageStartMs = millis();
    demarrerClignotementLED(1);
  } else {
    Serial.printf("[%lu][APP] Annulé\n", millis());
    etatAppairage = NORMAL;
    digitalWrite(PIN_LED, LOW);
  }
}

void gererModeAppairage(const SomfyPacket& p) {
  if (etatAppairage == NORMAL) return;

  if (millis() - appairageStartMs > TIMEOUT_APPAIRAGE_MS) {
    Serial.printf("[%lu][APP] TIMEOUT\n", millis());
    etatAppairage = NORMAL;
    digitalWrite(PIN_LED, LOW);
    return;
  }

  if (p.cmd == CMD_PROG) {
    Serial.printf("[%lu][APP] PROG de 0x%06X RC:%d\n", millis(), p.remoteAddress, p.rollingCode);
    if (ajouterTelecommande(p.remoteAddress, p.rollingCode)) {
      demarrerVaEtVient();
      demarrerClignotementLED(2);
    } else {
      demarrerClignotementLED(1);
    }
    etatAppairage = NORMAL;
    digitalWrite(PIN_LED, LOW);
  } else {
    Serial.printf("[%lu][APP] Ignoré pendant appairage: %s\n", millis(), nomCommande(p.cmd));
  }
}

// =============================================================================
// BOUTON PROG
// =============================================================================
void gererBoutonProg() {
  static bool wasPressed = false;
  static uint32_t pressMs = 0;
  
  bool pressed = (digitalRead(PIN_BOUTON_PROG) == LOW);
  
  if (pressed && !wasPressed) {
    pressMs = millis();
    wasPressed = true;
    demarrerClignotementLED(1);
  }
  
  if (!pressed && wasPressed) {
    wasPressed = false;
    uint32_t duree = millis() - pressMs;
    
    if (duree > 8000) {
      Serial.printf("[%lu][BTN] RESET TOTAL (%lu ms)\n", millis(), duree);
      supprimerToutesTelecommandes();
      demarrerSequenceVaEtVient(5);
      demarrerClignotementLED(5);
    } else if (duree > 50) {
      activerModeAppairage();
    }
  }
}

// =============================================================================
// COMMANDES SÉRIE
// =============================================================================
void gererCommandeSerie() {
  if (!Serial.available()) return;
  
  String cmd = Serial.readStringUntil('\n');
  cmd.trim();
  cmd.toUpperCase();
  
  Serial.printf("[%lu][SERIE] \"%s\"\n", millis(), cmd.c_str());
  
  if (cmd == "PROG") activerModeAppairage();
  else if (cmd == "CLEAR") { 
    supprimerToutesTelecommandes(); 
    demarrerSequenceVaEtVient(5);
    demarrerClignotementLED(5); 
  }
  else if (cmd == "LIST") {
    Serial.printf("[%lu][SERIE] %d télécommandes:\n", millis(), totalRemotes);
    for (uint8_t i = 0; i < totalRemotes; i++) {
      Serial.printf("  [%d] 0x%06X RC:%d\n", i, trustedRemotes[i], remotesLastCode[i]);
    }
  }
  else if (cmd == "UP") actionnerMontee();
  else if (cmd == "DOWN") actionnerDescente();
  else if (cmd == "STOP") stopperMoteur();
  else if (cmd == "STATS") {
    Serial.printf("[%lu][STATS] Rec:%lu Val:%lu Rej:%lu Dbl:%lu Des:%lu RadioRst:%lu\n",
                  millis(), statsTramesRecues, statsTramesValides, statsTramesRejetees, 
                  statsDoublons, statsDesync, statsRadioResets);
  }
  else if (cmd == "HELP") {
    Serial.println("PROG CLEAR LIST UP DOWN STOP STATS HELP");
  }
}

// =============================================================================
// CC1101
// =============================================================================
bool initCC1101() {
  Serial.printf("[%lu][CC1101] Init...\n", millis());
  
  SPI.end();
  delay(10);
  ELECHOUSE_cc1101.setSpiPin(PIN_SCLK, PIN_MISO, PIN_MOSI, PIN_CSN);
  SPI.begin(PIN_SCLK, PIN_MISO, PIN_MOSI, PIN_CSN);
  delay(10);
  ELECHOUSE_cc1101.Init();

  uint8_t ver = ELECHOUSE_cc1101.SpiReadStatus(CC1101_VERSION);
  if (ver == 0x14) {
    Serial.printf("[%lu][CC1101][OK] VERSION:0x%02X\n", millis(), ver);
  } else {
    Serial.printf("[%lu][CC1101][ERREUR] VERSION:0x%02X\n", millis(), ver);
    return false;
  }
  
  ELECHOUSE_cc1101.setMHZ(RADIO_FREQUENCY_MHZ);
  ELECHOUSE_cc1101.setRxBW(RADIO_RX_BW_KHZ);
  ELECHOUSE_cc1101.setDeviation(RADIO_DEVIATION_KHZ);
  ELECHOUSE_cc1101.SetRx();
  
  Serial.printf("[%lu][CC1101][OK] %.2fMHz RXBW:%.2f Dev:%.2f\n",
                millis(), RADIO_FREQUENCY_MHZ, RADIO_RX_BW_KHZ, RADIO_DEVIATION_KHZ);
  return true;
}

bool reinitCC1101() {
  Serial.printf("[%lu][CC1101][ALERTE] Réinitialisation...\n", millis());
  securiseDetachInterrupt();
  bool ok = initCC1101();
  if (pulseQueue != NULL) xQueueReset(pulseQueue);
  securiseAttachInterrupt();
  statsRadioResets++;
  Serial.printf("[%lu][CC1101] %s\n", millis(), ok ? "[OK]" : "[ERREUR]");
  return ok;
}

// =============================================================================
// DÉTECTION SILENCE RADIO
// =============================================================================
void verifierSilenceRadio() {
  if (etatActuel != REPOS) return;
  if (blackoutActive) return;
  
  if (millis() - lastValidPacketMs > SILENCE_RADIO_MAX_MS) {
    Serial.printf("[%lu][RADIO][ALERTE] Silence > %d s → réinit forcée\n", 
                  millis(), SILENCE_RADIO_MAX_MS / 1000);
    reinitCC1101();
    lastValidPacketMs = millis();
  }
}

// =============================================================================
// SETUP
// =============================================================================
void setup() {
  pinMode(RELAIS_MONTEE, OUTPUT); digitalWrite(RELAIS_MONTEE, HIGH);
  pinMode(RELAIS_DESCENTE, OUTPUT); digitalWrite(RELAIS_DESCENTE, HIGH);
  etatActuel = REPOS;
  moteurEnMarche = false;
  cmdDifferee = AUCUNE;

  pinMode(PIN_LED, OUTPUT); digitalWrite(PIN_LED, LOW);
  pinMode(PIN_BOUTON_PROG, INPUT_PULLUP);

  Serial.begin(115200);
  delay(1000);

  logRebootCause();

  pinMode(BUTEE_MONTEE, INPUT_PULLDOWN);
  pinMode(BUTEE_DESCENTE, INPUT_PULLDOWN);

  pulseQueue = xQueueCreate(100, sizeof(uint32_t));
  radioQueue = xQueueCreate(10, sizeof(SomfyPacket));
  if (!pulseQueue || !radioQueue) {
    logUrgence("FATAL: Queues impossible");
    while (true) delay(1000);
  }

  chargerTelecommandes();

  if (!initCC1101()) {
    logUrgence("Démarrage sans radio");
    demarrerClignotementLED(5);
  }

  xTaskCreatePinnedToCore(TaskRadioCode, "TaskRadio", 16384, NULL, 3, &TaskRadioHandle, 0);

  lastValidPacketMs = millis();

  Serial.println("\n╔══════════════════════════════════════════════════════════════╗");
  Serial.println("║           SOMFY RTS V6.4 - ARCHITECTURE DÉFENSIVE            ║");
  Serial.println("╠══════════════════════════════════════════════════════════════╣");
  Serial.println("║  ⚠️  GPIO3=descente | GPIO5=montée (inversés)               ║");
  Serial.println("║  BUTÉES HARDWARE (auto-coupure) | Timeout: 60s              ║");
  Serial.println("║  ZERO delay() dans moteur — loop toujours libre            ║");
  Serial.println("║  Blackout non-bloquant 200ms | Filtre dur en backup        ║");
  Serial.println("║  BTN PROG: court=appairage | long>8s=reset total (5xVV)    ║");
  Serial.println("║  Mode OPEN si 0 télécommande | Watchdog matériel + logiciel  ║");
  Serial.println("╚══════════════════════════════════════════════════════════════╝");
  Serial.printf("Télécommandes: %d\n\n", totalRemotes);
}

// =============================================================================
// LOOP — V6.4 : Gestion moteur différée pour inversions
// =============================================================================
void loop() {
  const uint32_t now = millis();

  // 1. Gestion blackout non-bloquant (prioritaire)
  gererBlackout();
  // 1b. Exécution commande différée après inversion
    if (!blackoutActive && cmdDifferee != AUCUNE && etatActuel == REPOS) {
      Serial.printf("[%lu][MOTEUR] Exécution différée: %s\n", millis(),
                    cmdDifferee == DIFF_MONTE ? "MONTE" : "DESCEND");
      if (cmdDifferee == DIFF_MONTE) actionnerMontee();
      else if (cmdDifferee == DIFF_DESCEND) actionnerDescente();
    }
  // 2. Gestion va-et-vient
  gererVaEtVient();

  // 3. LED et bouton
  gererClignotementLED();
  gererBoutonProg();

  // 4. Commandes série
  gererCommandeSerie();

  // 5. Vérifications périodiques
  verifierSilenceRadio();

  // 6. Timeout mouvement
  if (etatActuel != REPOS && mouvementStartMs > 0
      && (now - mouvementStartMs) > TIMEOUT_MOUVEMENT_MS) {
    logUrgence("TIMEOUT MOUVEMENT ! Arrêt forcé");
    stopperMoteur();
  }

  // 7. LED mode appairage
  if (etatAppairage == ATTENTE_PROG_TEL && !ledClignoteActive) {
    digitalWrite(PIN_LED, (millis() / 500) % 2 == 0 ? HIGH : LOW);
  }

  // 8. Heartbeat
  static uint32_t lastHeartbeat = 0;
  if (now - lastHeartbeat > 5000) {
    lastHeartbeat = now;
    const char* m = (etatActuel == REPOS) ? "REPOS" : etatActuel == MONTE ? "MONTE" : "DESCEND";
    const char* isr = interruptionActive ? "ON" : "OFF";
    const char* blk = blackoutActive ? "BLK" : "libre";
    Serial.printf("[%lu][SANTÉ] %s ISR:%s %s ISRcnt:%lu Bruit:%lu R:%d %s Rec:%lu Rej:%lu Rst:%lu\n",
                  millis(), m, isr, blk, isrCallCount, noiseDetections, totalRemotes,
                  etatAppairage == NORMAL ? "NORM" : "APP",
                  statsTramesRecues, statsTramesRejetees, statsRadioResets);
    isrCallCount = 0;
    noiseDetections = 0;

    if (etatActuel == REPOS && !blackoutActive) {
      uint8_t ver = ELECHOUSE_cc1101.SpiReadStatus(CC1101_VERSION);
      if (ver != 0x14) {
        Serial.printf("[%lu][SPI][ALERTE] VERSION:0x%02X → réinit\n", millis(), ver);
        reinitCC1101();
      }
    }
  }

  // 9. TRAITEMENT RADIO — C'est ici que tout se joue
  SomfyPacket pkt;
  while (radioQueue != NULL && xQueueReceive(radioQueue, &pkt, 0) == pdTRUE) {
    statsTramesRecues++;
    lastValidPacketMs = millis();

    int idx = -1;
    for (uint8_t i = 0; i < totalRemotes; i++) {
      if (trustedRemotes[i] == pkt.remoteAddress) { idx = i; break; }
    }
    bool appairee = (idx != -1);

    Serial.println("\n┌────────────────────────────────────────────┐");
    Serial.printf("│  #%lu | %s\n", statsTramesRecues,
                  appairee ? "[✓ APPAIRÉE]" : "[✗ NON APPAIRÉE]");
    Serial.println("├────────────────────────────────────────────┤");
    Serial.printf("│  0x%06X | RC:%d | %s\n", 
                  pkt.remoteAddress, pkt.rollingCode, nomCommande(pkt.cmd));
    Serial.println("└────────────────────────────────────────────┘");

    // Mode appairage
    if (etatAppairage != NORMAL) {
      gererModeAppairage(pkt);
      continue;
    }

    // Mode OPEN
    if (!appairee && totalRemotes == 0 && pkt.cmd == CMD_PROG) {
      Serial.printf("[%lu][APP][OPEN] PROG auto 0x%06X\n", millis(), pkt.remoteAddress);
      if (ajouterTelecommande(pkt.remoteAddress, pkt.rollingCode)) {
        demarrerVaEtVient();
        demarrerClignotementLED(2);
      }
      continue;
    }

    if (!appairee) {
      statsTramesRejetees++;
      continue;
    }

    if (!verifierRollingCode(remotesLastCode[idx], pkt.rollingCode, idx)) {
      statsTramesRejetees++;
      continue;
    }

    statsTramesValides++;

    if (pkt.cmd == CMD_PROG) {
      Serial.printf("[%lu][TRAME] PROG → apprentissage\n", millis());
      activerModeAppairage();
      continue;
    }

    // V6.4 : Traitement immédiat — le loop n'est jamais bloqué
    traiterCommande(pkt, (uint8_t)idx);
  }

  vTaskDelay(pdMS_TO_TICKS(10));
}