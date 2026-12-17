import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';

let ExpoSpeechRecognitionModule = null;
let useSpeechRecognitionEvent = () => {};

try {
  const speechPkg = require('expo-speech-recognition');
  ExpoSpeechRecognitionModule = speechPkg.ExpoSpeechRecognitionModule || null;
  if (typeof speechPkg.useSpeechRecognitionEvent === 'function') {
    useSpeechRecognitionEvent = speechPkg.useSpeechRecognitionEvent;
  }
} catch {
  // Safe fallback if native module is not linked in current environment
}

const DEFAULT_API_BASE_URL = 'https://surakshanet-backend-dp62.onrender.com';

const COLORS = {
  background: '#0a0a0c',
  card: '#151518',
  cardAlt: '#1a1a24',
  border: '#2c2c2e',
  purple: '#A855F7',
  purpleDark: '#7135C8',
  accent: '#FF2D55',
  cyan: '#22D3EE',
  white: '#F8F7FF',
  muted: '#8e8e93',
  green: '#34c759',
  red: '#FF3B30',
  amber: '#ff9500',
  blue: '#0A84FF',
};

const DISTRESS_PHRASES = [
  'help',
  'help me',
  'bachao',
  'bachaao',
  'police',
  'save me',
  'emergency',
];

const ASK_AI_SUGGESTIONS = [
  "Hi, I'm Saniya — how can you help?",
  'How does Voice Guard trigger SOS?',
  'What happens after the 10s 112 pop-up?',
  'How does live GPS tracking work?',
  'What should I do in an emergency?',
];

const INITIAL_ACTIVITY = [
  {
    id: '1',
    title: 'SurakshaNet active',
    detail: 'Always-ready voice guard & live GPS tracking standing by',
    time: 'Today',
    icon: 'shield-checkmark-outline',
    color: COLORS.green,
  },
];

const INITIAL_CHAT = [
  {
    id: 'bot-welcome',
    sender: 'bot',
    text:
      "Hello! I'm your SurakshaNet Ask AI assistant. Ask me anything about Voice Guard, the 10-second countdown, the 112 emergency call pop-up, direct live GPS tracking, safe zones, or emergency steps.",
  },
];

const EMPTY_USER = {
  id: null,
  name: '',
  email: '',
  phone: '',
  blood_group: 'B+',
  emergency_contact: '',
  isAuthenticated: false,
};

function extractUserName(text) {
  const match = text.match(
    /\b(?:i am|i'm|im|my name is|this is|call me)\s+([a-zA-Z]+)\b/i
  );
  if (!match || !match[1]) return null;
  const candidate = match[1].trim();
  const blocked = ['here', 'fine', 'good', 'okay', 'ok', 'safe', 'lost', 'scared', 'help'];
  if (blocked.includes(candidate.toLowerCase())) return null;
  return candidate.charAt(0).toUpperCase() + candidate.slice(1).toLowerCase();
}

function getAskAIReply(rawQuestion, currentName) {
  const trimmed = (rawQuestion || '').trim();
  const q = trimmed.toLowerCase();

  if (!q) {
    return 'Ask me anything about SurakshaNet, Voice Guard, the 10-second countdown, the 112 call pop-up, live GPS tracking, or safety steps.';
  }

  const detectedName = extractUserName(trimmed);
  const activeName = detectedName || currentName;

  const isGreeting =
    /^(hi+|hello+|hey+|good morning|good afternoon|good evening)[!.?\s]*$/i.test(trimmed);

  if (detectedName) {
    return `Hello ${detectedName}! How can I help you today? You can ask me how Voice Guard works, what happens during the 10-second countdown and 112 pop-up, or how live GPS tracking keeps you protected.`;
  }

  if (isGreeting) {
    return activeName
      ? `Hello ${activeName}! How can I help you today?`
      : 'Hello! How can I help you today?';
  }

  if (q.includes('who are you') || q.includes('what can you do')) {
    return (
      "I'm the SurakshaNet Ask AI assistant. I help you understand how spoken distress triggers work, how the 10-second countdown and 112 pop-up escalate, how live GPS tracking runs, and what steps to follow in an emergency."
    );
  }

  if (
    q.includes('voice') ||
    q.includes('mic') ||
    q.includes('guard') ||
    q.includes('bachao') ||
    q.includes('speak')
  ) {
    return (
      'Voice Guard stays enabled by default so you do not have to switch it on manually during a stressful moment.\n' +
      '• When you speak distress words like "Help", "Help me", "Bachao", or "Police", a 10-second SOS countdown starts automatically.\n' +
      '• Tap the countdown button to cancel if triggered accidentally, or let it run to escalate.'
    );
  }

  if (
    q.includes('112') ||
    q.includes('pop') ||
    q.includes('gps') ||
    q.includes('location') ||
    q.includes('track')
  ) {
    return (
      'Emergency Escalation Flow:\n' +
      '1. After the 10-second SOS countdown finishes, the 112 Emergency Call pop-up opens with a 10-second window.\n' +
      '2. If the call is not picked up within 10 seconds, the pop-up closes automatically and shifts into Direct Live Location Tracking (radar + live GPS coordinates + Activity log).\n' +
      '3. Your live and last-known coordinates stay updated so responders can trace your position.'
    );
  }

  if (q.includes('safe zone') || q.includes('campus') || q.includes('zone')) {
    return (
      'Safe Zones monitor trusted areas such as your college campus (500 m radius in the Safe Zones tab). You can toggle zone monitoring anytime and review safety events in Activity.'
    );
  }

  if (
    q.includes('emergency') ||
    q.includes('danger') ||
    q.includes('unsafe') ||
    q.includes('step') ||
    q.includes('cancel')
  ) {
    return (
      'If you feel unsafe or are in an emergency:\n' +
      '1. Keep Voice Guard active or press SOS immediately.\n' +
      '2. If triggered by mistake, tap the active countdown button right away to cancel.\n' +
      '3. In a real emergency, let the countdown reach the 112 pop-up and continue into Direct Live Location Tracking while moving toward a safe, populated area.'
    );
  }

  if (q.includes('login') || q.includes('sign up') || q.includes('signup') || q.includes('account')) {
    return (
      'Your account, blood group, and emergency contact are synced with the backend database so your safety profile and alerts stay linked.'
    );
  }

  return (
    `You asked: "${trimmed}"\n` +
    `I can help with Voice Guard, the 10-second countdown, the 112 call pop-up, direct live GPS tracking, Safe Zones, and emergency safety steps. What specific detail would you like to know?`
  );
}

function hasSpokenDistress(transcript) {
  const spoken = (transcript || '').trim().toLowerCase();
  if (!spoken) return null;
  return DISTRESS_PHRASES.find((phrase) => spoken.includes(phrase)) || null;
}

function safeVibrate(pattern, repeat = false) {
  if (Platform.OS === 'web') return;
  try {
    if (Array.isArray(pattern)) {
      Vibration.vibrate(pattern, repeat);
    } else {
      Vibration.vibrate(pattern);
    }
  } catch {
    // Ignore unsupported vibration environments
  }
}

function stopSafeVibrate() {
  if (Platform.OS === 'web') return;
  try {
    Vibration.cancel();
  } catch {
    // Ignore unsupported vibration environments
  }
}

function SectionHeading({ title }) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
}

function MetricCard({ icon, label, value, tint, onPress }) {
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={styles.metricCard}>
      <View style={[styles.metricIcon, { backgroundColor: `${tint}20` }]}>
        <Ionicons name={icon} size={21} color={tint} />
      </View>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue} numberOfLines={1}>
        {value}
      </Text>
    </TouchableOpacity>
  );
}

function ProfileInfo({ icon, title, value, tint = COLORS.accent }) {
  return (
    <View style={styles.profileInfo}>
      <View style={[styles.listIcon, { backgroundColor: `${tint}20` }]}>
        <Ionicons name={icon} size={20} color={tint} />
      </View>
      <View style={styles.settingCopy}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.mutedText}>{value || 'Not provided'}</Text>
      </View>
    </View>
  );
}

export default function IndexScreen() {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 0);

  const [activeTab, setActiveTab] = useState('Home');
  const [showSettings, setShowSettings] = useState(false);

  const [apiBaseUrl, setApiBaseUrl] = useState(DEFAULT_API_BASE_URL);
  const [backendConnected, setBackendConnected] = useState(false);

  const [currentUser, setCurrentUser] = useState(EMPTY_USER);
  const [authMode, setAuthMode] = useState('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authBloodGroup, setAuthBloodGroup] = useState('B+');
  const [authEmergencyContact, setAuthEmergencyContact] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authFeedback, setAuthFeedback] = useState('');

  const [guardianPreference, setGuardianPreference] = useState(true);
  const [collegeZoneEnabled, setCollegeZoneEnabled] = useState(true);

  const [voiceStatus, setVoiceStatus] = useState(
    'Always-Ready Voice Guard ON · Say "Help" or "Bachao"'
  );
  const [lastHeardText, setLastHeardText] = useState('No distress speech heard yet');
  const [lastKnownLocation, setLastKnownLocation] = useState({
    label: '23.1765° N, 75.7885° E',
    coords: { latitude: 23.1765, longitude: 75.7885 },
    updatedAt: null,
  });

  const [sosCountdown, setSosCountdown] = useState(null);
  const [showCallPopup, setShowCallPopup] = useState(false);
  const [callPopupSeconds, setCallPopupSeconds] = useState(10);
  const [liveTrackingActive, setLiveTrackingActive] = useState(false);

  const [statusMessage, setStatusMessage] = useState(
    'Always-Ready · SOS triggers on spoken distress ("Help / Bachao")'
  );
  const [activity, setActivity] = useState(INITIAL_ACTIVITY);

  const [assistantUserName, setAssistantUserName] = useState('User');
  const [chatMessages, setChatMessages] = useState(INITIAL_CHAT);
  const [chatInput, setChatInput] = useState('');

  const pulse = useRef(new Animated.Value(1)).current;
  const radarAnim = useRef(new Animated.Value(0)).current;
  const waveAnims = useRef([...Array(5)].map(() => new Animated.Value(10))).current;

  const sosTriggeredRef = useRef(false);
  const webSpeechRef = useRef(null);
  const nativeListeningRef = useRef(false);

  const normalizedBaseUrl = apiBaseUrl.trim().replace(/\/+$/, '') || DEFAULT_API_BASE_URL;
  const isLoggedIn = Boolean(currentUser.isAuthenticated);
  const activeUserLabel = currentUser.name || currentUser.email || 'User';

  useEffect(() => {
    const btnAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.04, duration: 1050, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 1050, useNativeDriver: true }),
      ])
    );
    btnAnim.start();

    const radar = Animated.loop(
      Animated.timing(radarAnim, {
        toValue: 1,
        duration: 2000,
        useNativeDriver: true,
      })
    );
    radar.start();

    return () => {
      btnAnim.stop();
      radar.stop();
    };
  }, [pulse, radarAnim]);

  useEffect(() => {
    let loopAnim;
    if (isLoggedIn && guardianPreference && sosCountdown === null && !showCallPopup) {
      const bars = waveAnims.map((anim) =>
        Animated.sequence([
          Animated.timing(anim, {
            toValue: Math.random() * 18 + 14,
            duration: 280,
            useNativeDriver: false,
          }),
          Animated.timing(anim, {
            toValue: 9,
            duration: 280,
            useNativeDriver: false,
          }),
        ])
      );
      loopAnim = Animated.loop(Animated.stagger(100, bars));
      loopAnim.start();
    } else {
      waveAnims.forEach((anim) => anim.setValue(9));
    }
    return () => {
      if (loopAnim) loopAnim.stop();
    };
  }, [isLoggedIn, guardianPreference, sosCountdown, showCallPopup, waveAnims]);

  const addActivity = (title, detail, color = COLORS.accent, icon = 'alert-circle') => {
    setActivity((prev) => [
      {
        id: String(Date.now() + Math.random()),
        title,
        detail,
        time: 'Just now',
        icon,
        color,
      },
      ...prev,
    ]);
  };

  const pushBackendUpdate = async (endpoint, payload) => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(`${normalizedBaseUrl}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        setBackendConnected(true);
        return true;
      }
      return false;
    } catch {
      setBackendConnected(false);
      return false;
    }
  };

  const handleAuthSubmit = async () => {
    const cleanEmail = authEmail.trim().toLowerCase();
    const cleanPassword = authPassword;

    if (!cleanEmail || !cleanPassword) {
      setAuthFeedback('Please enter both email and password.');
      return;
    }

    if (authMode === 'signup' && !authName.trim()) {
      setAuthFeedback('Please enter your full name to sign up.');
      return;
    }

    setAuthLoading(true);
    setAuthFeedback('');

    const endpoints =
      authMode === 'signup'
        ? ['/api/auth/signup/', '/api/signup/', '/api/register/']
        : ['/api/auth/login/', '/api/login/', '/api/token/'];

    const body =
      authMode === 'signup'
        ? {
            name: authName.trim(),
            username: cleanEmail,
            email: cleanEmail,
            phone: authPhone.trim(),
            password: cleanPassword,
            blood_group: authBloodGroup.trim(),
            emergency_contact: authEmergencyContact.trim(),
          }
        : {
            email: cleanEmail,
            username: cleanEmail,
            password: cleanPassword,
          };

    let anyNetworkReach = false;
    let lastServerError = '';

    for (const endpoint of endpoints) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      try {
        const res = await fetch(`${normalizedBaseUrl}${endpoint}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          signal: controller.signal,
        });
        clearTimeout(timer);
        anyNetworkReach = true;

        let data = {};
        try {
          data = await res.json();
        } catch {
          data = {};
        }

        if (res.ok) {
          setBackendConnected(true);
          const loggedUser = data?.user || data || {};
          const resolvedName =
            loggedUser.name ||
            loggedUser.full_name ||
            authName.trim() ||
            cleanEmail.split('@')[0];

          const nextUser = {
            id: loggedUser.id || null,
            name: resolvedName,
            email: loggedUser.email || cleanEmail,
            phone: loggedUser.phone || authPhone.trim() || '',
            blood_group: loggedUser.blood_group || authBloodGroup.trim() || 'B+',
            emergency_contact: loggedUser.emergency_contact || authEmergencyContact.trim() || '',
            isAuthenticated: true,
          };

          setCurrentUser(nextUser);
          setAssistantUserName(resolvedName.split(' ')[0] || resolvedName);
          setActiveTab('Home');
          setAuthPassword('');
          setShowPassword(false);
          setAuthFeedback('');
          addActivity(
            authMode === 'signup' ? 'Account Created' : 'Signed In',
            `Logged in as ${nextUser.name} (${nextUser.email})`,
            COLORS.green,
            'person-circle'
          );
          setStatusMessage(`Welcome ${nextUser.name} · SurakshaNet protection active`);
          setAuthLoading(false);
          return;
        }

        if (res.status !== 404) {
          lastServerError =
            data?.error ||
            data?.detail ||
            data?.message ||
            `Server rejected request (HTTP ${res.status}).`;
          break;
        }
      } catch {
        clearTimeout(timer);
      }
    }

    setAuthLoading(false);

    if (anyNetworkReach) {
      setBackendConnected(true);
      setAuthFeedback(
        lastServerError ||
          'Authentication endpoint not found on server. Check Django auth URLs.'
      );
    } else {
      setBackendConnected(false);
      setAuthFeedback(`Cannot reach backend at ${normalizedBaseUrl}. Check Wi-Fi & server.`);
    }
  };

  const handleLogout = () => {
    setSosCountdown(null);
    setShowCallPopup(false);
    setLiveTrackingActive(false);
    sosTriggeredRef.current = false;
    stopSafeVibrate();
    setCurrentUser(EMPTY_USER);
    setAuthMode('login');
    setAuthPassword('');
    setShowPassword(false);
    setAuthFeedback('');
  };

  useEffect(() => {
    if (!isLoggedIn) return;

    let active = true;
    let permissionGranted = false;
    let isFetching = false;

    const ensurePermissionOnce = async () => {
      try {
        const current = await Location.getForegroundPermissionsAsync();
        if (current.status === 'granted') {
          permissionGranted = true;
          return true;
        }
        const req = await Location.requestForegroundPermissionsAsync();
        permissionGranted = req.status === 'granted';
        return permissionGranted;
      } catch {
        return false;
      }
    };

    const fetchGPSOnce = async () => {
      if (isFetching || !active) return;
      isFetching = true;
      try {
        const ok = permissionGranted || (await ensurePermissionOnce());
        let nextLoc = lastKnownLocation;

        if (ok && active) {
          const lastKnown = await Location.getLastKnownPositionAsync({});
          const pos =
            lastKnown ||
            (await Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.Low,
            }));

          if (pos && active) {
            nextLoc = {
              label: `${pos.coords.latitude.toFixed(4)}° N, ${pos.coords.longitude.toFixed(4)}° E`,
              coords: { latitude: pos.coords.latitude, longitude: pos.coords.longitude },
              updatedAt: new Date().toLocaleTimeString(),
            };
            setLastKnownLocation(nextLoc);
          }
        }

        await pushBackendUpdate('/api/location/update/', {
          user: activeUserLabel,
          email: currentUser.email,
          location_label: nextLoc.label,
          coords: nextLoc.coords,
          live_tracking: liveTrackingActive,
          stage: liveTrackingActive ? 'direct_live_tracking' : 'gps_update',
        });
      } catch {
        // Keep previous coordinates
      } finally {
        isFetching = false;
      }
    };

    fetchGPSOnce();
    const interval = setInterval(fetchGPSOnce, liveTrackingActive ? 10000 : 25000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [isLoggedIn, liveTrackingActive, activeUserLabel, currentUser.email, normalizedBaseUrl]);

  const startSOSCountdown = async (sourceLabel, sourceType = 'manual') => {
    if (!isLoggedIn || sosTriggeredRef.current || showCallPopup) return;
    sosTriggeredRef.current = true;
    nativeListeningRef.current = false;
    setLiveTrackingActive(false);
    safeVibrate([350, 250, 350], true);
    setStatusMessage(`🚨 ${sourceLabel} — 10s countdown started`);
    addActivity(
      'SOS Countdown Started (10s)',
      `${sourceLabel} · Last GPS: ${lastKnownLocation.label}`,
      COLORS.accent,
      'mic'
    );
    setSosCountdown(10);

    const synced = await pushBackendUpdate('/api/sos/trigger/', {
      user: activeUserLabel,
      email: currentUser.email,
      source: sourceType,
      stage: 'countdown_10s',
      reason: sourceLabel,
      location: lastKnownLocation.label,
    });

    if (!synced) {
      setStatusMessage(`⚠️ Local 10s SOS running (${normalizedBaseUrl})`);
    }
  };

  useSpeechRecognitionEvent('result', (event) => {
    if (!isLoggedIn || !guardianPreference || sosTriggeredRef.current || showCallPopup) return;
    const results = event?.results || [];
    const latest = results[results.length - 1];
    const transcript = (latest?.transcript || '').trim();
    if (transcript) {
      setLastHeardText(`Heard: "${transcript}"`);
    }
    const matched = hasSpokenDistress(transcript);
    if (matched) {
      startSOSCountdown(`Spoken "${matched}" detected`, 'voice');
    }
  });

  useSpeechRecognitionEvent('end', () => {
    if (
      isLoggedIn &&
      Platform.OS !== 'web' &&
      ExpoSpeechRecognitionModule &&
      guardianPreference &&
      !sosTriggeredRef.current &&
      !showCallPopup &&
      nativeListeningRef.current
    ) {
      try {
        ExpoSpeechRecognitionModule.start({
          lang: 'en-IN',
          interimResults: true,
          continuous: true,
        });
      } catch {
        // Ignore restart error if busy
      }
    }
  });

  useSpeechRecognitionEvent('error', (event) => {
    if (Platform.OS !== 'web' && guardianPreference) {
      const errCode = event?.error || 'unknown';
      if (errCode === 'not-allowed' || errCode === 'permission-denied') {
        setVoiceStatus('Mic permission required · Check phone settings');
      } else {
        setVoiceStatus('Always-Ready · Speak "Help" or "Bachao"');
      }
    }
  });

  useEffect(() => {
    let active = true;

    const stopAllSpeech = () => {
      nativeListeningRef.current = false;
      if (Platform.OS !== 'web' && ExpoSpeechRecognitionModule) {
        try {
          ExpoSpeechRecognitionModule.stop();
        } catch {
          // Ignore
        }
      }
      if (webSpeechRef.current) {
        try {
          webSpeechRef.current.stop();
        } catch {
          // Ignore
        }
        webSpeechRef.current = null;
      }
    };

    const startSpeechGuard = async () => {
      if (!isLoggedIn || !guardianPreference || showCallPopup) {
        stopAllSpeech();
        if (isLoggedIn && !guardianPreference && active) {
          setVoiceStatus('Voice Guard Paused · Turn ON to resume listening');
        }
        return;
      }

      if (Platform.OS !== 'web') {
        if (!ExpoSpeechRecognitionModule) {
          if (active) {
            setVoiceStatus('Voice module unavailable in current build');
          }
          return;
        }

        try {
          const perm =
            typeof ExpoSpeechRecognitionModule.requestPermissionsAsync === 'function'
              ? await ExpoSpeechRecognitionModule.requestPermissionsAsync()
              : { granted: true };

          if (!active) return;

          if (perm?.granted === false && perm?.status !== 'granted') {
            setVoiceStatus('Mic/Speech permission denied · Allow in app settings');
            return;
          }

          nativeListeningRef.current = true;
          ExpoSpeechRecognitionModule.start({
            lang: 'en-IN',
            interimResults: true,
            continuous: true,
          });
          setVoiceStatus('Always-Ready · Say "Help" or "Bachao"');
        } catch {
          if (active) {
            setVoiceStatus('Always-Ready · Say "Help" or "Bachao"');
          }
        }
        return;
      }

      if (typeof window !== 'undefined') {
        const SpeechRecognition =
          window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
          setVoiceStatus('Speech API unavailable in this browser');
          return;
        }

        try {
          const rec = new SpeechRecognition();
          rec.continuous = true;
          rec.interimResults = true;
          rec.lang = 'en-IN';

          rec.onstart = () => {
            if (active) setVoiceStatus('Always-Ready · Say "Help" or "Bachao"');
          };

          rec.onresult = (event) => {
            if (!active || sosTriggeredRef.current || showCallPopup) return;
            for (let i = event.resultIndex; i < event.results.length; i += 1) {
              const transcript = (event.results[i][0]?.transcript || '').trim();
              if (transcript) {
                setLastHeardText(`Heard: "${transcript}"`);
              }
              const matched = hasSpokenDistress(transcript);
              if (matched) {
                startSOSCountdown(`Spoken "${matched}" detected`, 'voice');
                break;
              }
            }
          };

          rec.onerror = (e) => {
            if (!active) return;
            if (e?.error === 'not-allowed' || e?.error === 'service-not-allowed') {
              setVoiceStatus('Mic permission blocked by browser');
            } else {
              setVoiceStatus('Always-Ready · Speak "Help" or "Bachao"');
            }
          };

          rec.start();
          webSpeechRef.current = rec;
        } catch {
          if (active) setVoiceStatus('Unable to start browser speech listener');
        }
      }
    };

    startSpeechGuard();

    return () => {
      active = false;
      stopAllSpeech();
    };
  }, [isLoggedIn, guardianPreference, showCallPopup]);

  useEffect(() => {
    if (sosCountdown === null) return;

    if (sosCountdown <= 0) {
      setSosCountdown(null);
      setCallPopupSeconds(10);
      setShowCallPopup(true);
      safeVibrate([700, 900, 700], true);
      setStatusMessage('📞 112 Call Pop-Up active (10s before direct live GPS tracking)');
      addActivity(
        '112 Call Pop-Up Shown',
        '10s countdown ended · Waiting for pick-up or shift to live GPS tracking',
        COLORS.blue,
        'call'
      );
      pushBackendUpdate('/api/sos/trigger/', {
        user: activeUserLabel,
        email: currentUser.email,
        source: 'system',
        stage: 'call_112_popup',
        location: lastKnownLocation.label,
      });
      return;
    }

    const timer = setTimeout(() => {
      setSosCountdown((prev) => (prev === null ? null : prev - 1));
      safeVibrate(140);
    }, 1000);

    return () => clearTimeout(timer);
  }, [sosCountdown, lastKnownLocation.label, activeUserLabel, currentUser.email]);

  useEffect(() => {
    if (!showCallPopup) return;

    if (callPopupSeconds <= 0) {
      setShowCallPopup(false);
      stopSafeVibrate();
      sosTriggeredRef.current = false;
      setLiveTrackingActive(true);
      setActiveTab('Activity');
      setStatusMessage(
        `📍 112 call unanswered in 10s · Direct Live Location Tracking active (${lastKnownLocation.label})`
      );
      addActivity(
        'Direct Live Location Tracking Started',
        `112 call not picked up in 10s · Live GPS (${lastKnownLocation.label}) active`,
        COLORS.cyan,
        'location'
      );
      pushBackendUpdate('/api/location/update/', {
        user: activeUserLabel,
        email: currentUser.email,
        stage: 'direct_live_tracking',
        live_tracking: true,
        location_label: lastKnownLocation.label,
        coords: lastKnownLocation.coords,
      });
      return;
    }

    const timer = setTimeout(() => {
      setCallPopupSeconds((sec) => sec - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [showCallPopup, callPopupSeconds, lastKnownLocation, activeUserLabel, currentUser.email]);

  const handleCallPickedUp = () => {
    setShowCallPopup(false);
    stopSafeVibrate();
    sosTriggeredRef.current = false;
    setLiveTrackingActive(true);
    setStatusMessage(`🟢 112 Call Picked Up · Live Location (${lastKnownLocation.label}) shared`);
    addActivity(
      '112 Call Picked Up',
      `Call answered · Live GPS (${lastKnownLocation.label}) active`,
      COLORS.green,
      'shield-checkmark'
    );
  };

  const handleDismissCallPopupToTracking = () => {
    setShowCallPopup(false);
    stopSafeVibrate();
    sosTriggeredRef.current = false;
    setLiveTrackingActive(true);
    setActiveTab('Activity');
    setStatusMessage(
      `📍 Pop-up closed · Direct Live Location Tracking active (${lastKnownLocation.label})`
    );
    addActivity(
      'Direct Live Location Tracking Active',
      `Switched to live GPS tracking · ${lastKnownLocation.label}`,
      COLORS.cyan,
      'location'
    );
  };

  const handleMainSOSPress = () => {
    if (sosCountdown !== null || liveTrackingActive) {
      setSosCountdown(null);
      setLiveTrackingActive(false);
      sosTriggeredRef.current = false;
      stopSafeVibrate();
      setStatusMessage('Emergency reset · Always-Ready Voice Guard active');
      return;
    }
    startSOSCountdown('Manual SOS button', 'manual');
  };

  const handleSendHelpQuery = (presetQuery) => {
    const queryText = (typeof presetQuery === 'string' ? presetQuery : chatInput).trim();
    if (!queryText) return;

    const extracted = extractUserName(queryText);
    if (extracted) {
      setAssistantUserName(extracted);
    }

    const userMsg = {
      id: `u-${Date.now()}-${Math.random()}`,
      sender: 'user',
      text: queryText,
    };
    const botReply = {
      id: `b-${Date.now()}-${Math.random()}`,
      sender: 'bot',
      text: getAskAIReply(queryText, extracted || assistantUserName),
    };

    setChatMessages((prev) => [...prev, userMsg, botReply]);
    if (typeof presetQuery !== 'string') {
      setChatInput('');
    }
  };

  const renderOnboardingAuthGate = () => (
    <ScrollView
      contentContainerStyle={[styles.gateScroll, { paddingBottom: bottomInset + 24 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.gateHero}>
        <View style={styles.gateShieldIcon}>
          <Ionicons name="shield-checkmark" size={34} color={COLORS.accent} />
        </View>
        <Text style={styles.gateEyebrow}>WOMEN SAFETY &amp; EMERGENCY RESPONSE</Text>
        <Text style={styles.gateTitle}>
          SURAKSHA<Text style={{ color: COLORS.accent }}>NET</Text>
        </Text>
        <Text style={styles.gateSubtitle}>
          Sign up or log in to activate Voice Guard, live GPS tracking, and instant SOS alerts.
        </Text>
      </View>

      <View style={styles.gateCard}>
        <View style={styles.authSwitchRow}>
          <TouchableOpacity
            onPress={() => {
              setAuthMode('login');
              setAuthFeedback('');
            }}
            style={[styles.authTabPill, authMode === 'login' && styles.authTabPillActive]}
          >
            <Text
              style={[
                styles.authTabPillText,
                authMode === 'login' && styles.authTabPillTextActive,
              ]}
            >
              Log In
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              setAuthMode('signup');
              setAuthFeedback('');
            }}
            style={[styles.authTabPill, authMode === 'signup' && styles.authTabPillActive]}
          >
            <Text
              style={[
                styles.authTabPillText,
                authMode === 'signup' && styles.authTabPillTextActive,
              ]}
            >
              Sign Up
            </Text>
          </TouchableOpacity>
        </View>

        {authMode === 'signup' && (
          <TextInput
            value={authName}
            onChangeText={setAuthName}
            placeholder="Full Name"
            placeholderTextColor={COLORS.muted}
            style={styles.authInput}
          />
        )}

        <TextInput
          value={authEmail}
          onChangeText={setAuthEmail}
          placeholder="Email Address"
          placeholderTextColor={COLORS.muted}
          keyboardType="email-address"
          autoCapitalize="none"
          style={styles.authInput}
        />

        {authMode === 'signup' && (
          <>
            <TextInput
              value={authPhone}
              onChangeText={setAuthPhone}
              placeholder="Phone Number (e.g. +91 9876543210)"
              placeholderTextColor={COLORS.muted}
              keyboardType="phone-pad"
              style={styles.authInput}
            />
            <TextInput
              value={authBloodGroup}
              onChangeText={setAuthBloodGroup}
              placeholder="Blood Group (e.g. B+)"
              placeholderTextColor={COLORS.muted}
              style={styles.authInput}
            />
            <TextInput
              value={authEmergencyContact}
              onChangeText={setAuthEmergencyContact}
              placeholder="Emergency Contact Number"
              placeholderTextColor={COLORS.muted}
              keyboardType="phone-pad"
              style={styles.authInput}
            />
          </>
        )}

        <View style={styles.passwordRow}>
          <TextInput
            value={authPassword}
            onChangeText={setAuthPassword}
            placeholder="Password"
            placeholderTextColor={COLORS.muted}
            secureTextEntry={!showPassword}
            style={styles.passwordInput}
          />
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => setShowPassword((prev) => !prev)}
            style={styles.eyeToggleBtn}
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={19}
              color={showPassword ? COLORS.cyan : COLORS.muted}
            />
          </TouchableOpacity>
        </View>

        {!!authFeedback && <Text style={styles.authErrorText}>{authFeedback}</Text>}

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleAuthSubmit}
          disabled={authLoading}
          style={styles.authSubmitBtn}
        >
          {authLoading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.authSubmitText}>
              {authMode === 'signup' ? 'Create Account & Continue' : 'Log In to SurakshaNet'}
            </Text>
          )}
        </TouchableOpacity>

        <View style={styles.serverStrip}>
          <Text style={styles.serverStripLabel}>Server: {normalizedBaseUrl}</Text>
          <TextInput
            value={apiBaseUrl}
            onChangeText={setApiBaseUrl}
            placeholder="http://192.168.29.62:8000"
            placeholderTextColor={COLORS.muted}
            autoCapitalize="none"
            style={styles.serverMiniInput}
          />
        </View>
      </View>
    </ScrollView>
  );

  const renderHome = () => (
    <>
      <View style={styles.welcomeCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>
            {backendConnected ? 'BACKEND CONNECTED · LIVE SYNC' : 'ALWAYS-READY ZERO-TOUCH SAFETY'}
          </Text>
          <Text style={styles.welcomeName}>Hello, {currentUser.name.split(' ')[0]} 👋</Text>
          <Text style={styles.mutedText}>{voiceStatus}</Text>

          <View style={styles.homeTogglePill}>
            <Switch
              value={guardianPreference}
              onValueChange={setGuardianPreference}
              trackColor={{ false: '#454052', true: COLORS.green }}
              thumbColor="#FFFFFF"
              style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
            />
            <Text
              style={[
                styles.statusPillText,
                { color: guardianPreference ? COLORS.green : COLORS.amber, marginLeft: 6 },
              ]}
            >
              {guardianPreference ? 'Voice Guard ON' : 'Paused'}
            </Text>
          </View>
        </View>

        <View style={styles.brandOrb}>
          {guardianPreference && sosCountdown === null && !showCallPopup ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', height: 40 }}>
              {waveAnims.map((anim, idx) => (
                <Animated.View key={idx} style={[styles.waveBar, { height: anim }]} />
              ))}
            </View>
          ) : (
            <Ionicons name="mic-outline" size={24} color={COLORS.cyan} />
          )}
        </View>
      </View>

      <View style={styles.sosSection}>
        <Text style={styles.sosEyebrow}>
          {sosCountdown !== null
            ? `SOS COUNTDOWN · ${sosCountdown}s`
            : liveTrackingActive
              ? 'DIRECT LIVE TRACKING ACTIVE'
              : 'EMERGENCY ASSISTANCE'}
        </Text>

        <Animated.View style={{ transform: [{ scale: pulse }] }}>
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={handleMainSOSPress}
            style={[
              styles.sosButton,
              sosCountdown !== null && styles.sosButtonCountdown,
              liveTrackingActive && styles.sosButtonTracking,
            ]}
          >
            <Ionicons
              name={
                liveTrackingActive
                  ? 'location'
                  : sosCountdown !== null
                    ? 'close'
                    : 'alert'
              }
              size={30}
              color="#FFFFFF"
            />
            <Text style={styles.sosTitle}>
              {sosCountdown !== null ? `${sosCountdown}s` : liveTrackingActive ? 'LIVE' : 'SOS'}
            </Text>
            <Text style={styles.sosSubtitle}>
              {sosCountdown !== null
                ? 'TAP TO CANCEL'
                : liveTrackingActive
                  ? 'TRACKING · TAP STOP'
                  : 'VOICE / TAP SOS'}
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </View>

      <View
        style={[
          styles.notice,
          liveTrackingActive && { borderColor: COLORS.cyan, backgroundColor: '#091A23' },
        ]}
      >
        <Ionicons
          name={liveTrackingActive ? 'location' : 'information-circle-outline'}
          size={19}
          color={liveTrackingActive ? COLORS.cyan : COLORS.accent}
        />
        <View style={{ flex: 1, marginLeft: 8 }}>
          <Text style={[styles.noticeText, liveTrackingActive && { color: COLORS.cyan }]}>
            {statusMessage}
          </Text>
          <Text style={styles.mutedText}>{lastHeardText}</Text>
        </View>
      </View>

      <SectionHeading title="SAFETY OVERVIEW" />
      <View style={styles.metricsGrid}>
        <MetricCard
          icon="mic"
          label="Voice Guard"
          value={guardianPreference ? 'Always-Ready' : 'Paused'}
          tint={COLORS.green}
          onPress={() => setGuardianPreference(!guardianPreference)}
        />
        <MetricCard
          icon="location"
          label="Live Location"
          value={lastKnownLocation.label}
          tint={COLORS.cyan}
          onPress={() => setActiveTab('Activity')}
        />
        <MetricCard
          icon="time"
          label="Activity Log"
          value={`${activity.length} entries`}
          tint={COLORS.amber}
          onPress={() => setActiveTab('Activity')}
        />
        <MetricCard
          icon="shield-checkmark"
          label="Safe Zones"
          value={collegeZoneEnabled ? 'Active' : 'Off'}
          tint={COLORS.purple}
          onPress={() => setActiveTab('Safe Zones')}
        />
      </View>
    </>
  );

  const renderZones = () => (
    <>
      <SectionHeading title="YOUR SAFE PLACES" />
      <View style={styles.panel}>
        <View style={styles.settingRow}>
          <View style={styles.listIcon}>
            <Ionicons name="school" size={21} color={COLORS.accent} />
          </View>
          <View style={styles.settingCopy}>
            <Text style={styles.cardTitle}>Prashanti Institute Campus</Text>
            <Text style={styles.mutedText}>500 m radius · Active zone</Text>
          </View>
          <Switch
            value={collegeZoneEnabled}
            onValueChange={setCollegeZoneEnabled}
            trackColor={{ false: '#454052', true: COLORS.purple }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>
    </>
  );

  const renderActivity = () => (
    <>
      <SectionHeading title="DIRECT LIVE LOCATION TRACKING" />
      <View style={styles.radarCard}>
        <View style={styles.radarContainer}>
          <Animated.View
            style={[
              styles.radarRing,
              {
                transform: [
                  {
                    scale: radarAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.5, 2],
                    }),
                  },
                ],
                opacity: radarAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 0],
                }),
              },
            ]}
          />
          <Ionicons name="location" size={24} color={COLORS.cyan} style={styles.radarIcon} />
        </View>
        <View style={styles.radarTextContainer}>
          <Text style={styles.radarTitle}>
            {liveTrackingActive ? 'Direct Live Tracking Active' : 'GPS Radar Standby'}
          </Text>
          <Text style={styles.radarSubtitle}>📍 {lastKnownLocation.label}</Text>
          {lastKnownLocation.updatedAt && (
            <Text style={styles.mutedText}>Updated: {lastKnownLocation.updatedAt}</Text>
          )}
        </View>
      </View>

      <SectionHeading title="ACTIVITY HISTORY" />
      {activity.map((item) => (
        <View key={item.id} style={styles.activityCard}>
          <View style={[styles.listIcon, { backgroundColor: `${item.color}20` }]}>
            <Ionicons name={item.icon} size={21} color={item.color} />
          </View>
          <View style={styles.settingCopy}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.mutedText}>{item.detail}</Text>
            <Text style={styles.activityTime}>{item.time}</Text>
          </View>
        </View>
      ))}
    </>
  );

  const renderAskAI = () => (
    <>
      <View style={styles.askAiBanner}>
        <View style={styles.askAiBadge}>
          <Ionicons name="sparkles" size={14} color={COLORS.cyan} />
          <Text style={styles.askAiBadgeText}>ASK AI · SURAKSHANET GUIDE</Text>
        </View>
        <Text style={styles.askAiBannerSub}>
          Ask any question about how the app works, safety actions, voice triggers, or live GPS tracking.
        </Text>
      </View>

      <View style={styles.quickChipsRow}>
        {ASK_AI_SUGGESTIONS.map((promptText) => (
          <TouchableOpacity
            key={promptText}
            activeOpacity={0.8}
            onPress={() => handleSendHelpQuery(promptText)}
            style={styles.helpChip}
          >
            <Text style={styles.helpChipText}>{promptText}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.chatList}>
        {chatMessages.map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <View
              key={msg.id}
              style={[
                styles.chatBubble,
                isUser ? styles.userBubble : styles.botBubble,
              ]}
            >
              <Text style={styles.chatSender}>
                {isUser ? assistantUserName || 'You' : 'Ask AI'}
              </Text>
              <Text style={styles.chatText}>{msg.text}</Text>
            </View>
          );
        })}
      </View>

      <View style={styles.chatInputRow}>
        <TextInput
          value={chatInput}
          onChangeText={setChatInput}
          placeholder="Ask AI anything..."
          placeholderTextColor={COLORS.muted}
          style={styles.chatInput}
          onSubmitEditing={() => handleSendHelpQuery()}
          returnKeyType="send"
        />
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => handleSendHelpQuery()}
          style={styles.sendBtn}
        >
          <Ionicons name="send" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </>
  );

  const renderProfile = () => (
    <>
      <View style={styles.profileHero}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={42} color={COLORS.accent} />
        </View>
        <Text style={styles.profileName}>{currentUser.name}</Text>
        <Text style={styles.mutedText}>Verified Backend Account</Text>

        <View style={styles.authActionRow}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleLogout}
            style={styles.authBtnGhost}
          >
            <Text style={[styles.authBtnText, { color: COLORS.accent }]}>Log Out</Text>
          </TouchableOpacity>
        </View>
      </View>

      <SectionHeading title="PERSONAL INFORMATION" />
      <View style={styles.panel}>
        <ProfileInfo icon="call-outline" title="Phone number" value={currentUser.phone} />
        <View style={styles.separator} />
        <ProfileInfo icon="mail-outline" title="Email address" value={currentUser.email} />
        <View style={styles.separator} />
        <ProfileInfo
          icon="shield-outline"
          title="Emergency contact"
          value={currentUser.emergency_contact}
          tint={COLORS.cyan}
        />
      </View>

      <SectionHeading title="MEDICAL INFORMATION" />
      <View style={styles.panel}>
        <ProfileInfo icon="water" title="Blood group" value={currentUser.blood_group} tint={COLORS.red} />
        <View style={styles.separator} />
        <ProfileInfo icon="alert-circle" title="Allergies" value="None" tint={COLORS.amber} />
      </View>
    </>
  );

  const renderSettings = () => (
    <>
      <SectionHeading title="VOICE GUARD SETTINGS" />
      <View style={styles.panel}>
        <View style={styles.settingRow}>
          <View style={styles.settingCopy}>
            <Text style={styles.cardTitle}>Always-Ready Voice Guard</Text>
            <Text style={styles.mutedText}>
              Enabled by default · Triggers 10s SOS on spoken "Help" or "Bachao"
            </Text>
          </View>
          <Switch
            value={guardianPreference}
            onValueChange={setGuardianPreference}
            trackColor={{ false: '#454052', true: COLORS.purple }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

      <SectionHeading title="BACKEND SERVER URL" />
      <View style={styles.panel}>
        <View style={{ paddingVertical: 12 }}>
          <Text style={styles.cardTitle}>Django API Base URL</Text>
          <Text style={styles.mutedText}>
            Set to http://192.168.29.62:8000 for your phone on Wi-Fi
          </Text>
          <TextInput
            value={apiBaseUrl}
            onChangeText={setApiBaseUrl}
            placeholder="http://192.168.29.62:8000"
            placeholderTextColor={COLORS.muted}
            autoCapitalize="none"
            style={[styles.authInput, { marginTop: 10 }]}
          />
        </View>
      </View>
    </>
  );

  const content = showSettings
    ? renderSettings()
    : activeTab === 'Home'
      ? renderHome()
      : activeTab === 'Safe Zones'
        ? renderZones()
        : activeTab === 'Activity'
          ? renderActivity()
          : activeTab === 'Ask AI'
            ? renderAskAI()
            : renderProfile();

  const tabs = [
    { name: 'Home', icon: 'home-outline' },
    { name: 'Safe Zones', icon: 'map-outline' },
    { name: 'Activity', icon: 'notifications-outline' },
    { name: 'Ask AI', icon: 'sparkles-outline' },
    { name: 'Profile', icon: 'person-outline' },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
      <View style={styles.app}>
        {!isLoggedIn ? (
          renderOnboardingAuthGate()
        ) : (
          <>
            <View style={styles.header}>
              <Text style={styles.headerTitle}>
                SURAKSHA<Text style={{ color: COLORS.accent }}>NET</Text>
              </Text>

              <TouchableOpacity
                onPress={() => setShowSettings(!showSettings)}
                style={styles.headerButton}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={showSettings ? 'close' : 'settings-outline'}
                  size={22}
                  color={COLORS.white}
                />
              </TouchableOpacity>
            </View>

            <ScrollView
              key={showSettings ? 'settings' : activeTab}
              contentContainerStyle={[
                styles.page,
                { paddingBottom: bottomInset + 96 },
              ]}
              showsVerticalScrollIndicator={false}
            >
              {content}
            </ScrollView>

            {!showSettings && (
              <View
                style={[
                  styles.bottomBar,
                  {
                    paddingBottom: bottomInset + 10,
                    minHeight: 56 + bottomInset + 10,
                  },
                ]}
              >
                {tabs.map((tab) => (
                  <TouchableOpacity
                    key={tab.name}
                    activeOpacity={0.75}
                    onPress={() => setActiveTab(tab.name)}
                    style={styles.tabButton}
                  >
                    <Ionicons
                      name={tab.icon}
                      size={20}
                      color={activeTab === tab.name ? COLORS.accent : COLORS.muted}
                    />
                    <Text style={[styles.tabLabel, activeTab === tab.name && styles.tabLabelActive]}>
                      {tab.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </>
        )}

        <Modal
          visible={isLoggedIn && showCallPopup}
          transparent
          animationType="fade"
          onRequestClose={handleDismissCallPopupToTracking}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.callPopupCard}>
              <View style={styles.callBadge}>
                <Ionicons name="call" size={26} color="#FFFFFF" />
              </View>
              <Text style={styles.callNumber}>112</Text>
              <Text style={styles.callTitle}>EMERGENCY POLICE CALL</Text>
              <Text style={styles.callSub}>
                If not picked up in {callPopupSeconds}s, pop-up closes & live GPS tracking starts
              </Text>

              <View style={styles.popupActions}>
                <TouchableOpacity
                  onPress={handleDismissCallPopupToTracking}
                  style={styles.declineBtn}
                >
                  <Ionicons name="close-circle" size={18} color="#FFFFFF" />
                  <Text style={styles.popupBtnText}>SKIP / TRACK</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={handleCallPickedUp} style={styles.answerBtn}>
                  <Ionicons name="call" size={18} color="#FFFFFF" />
                  <Text style={styles.popupBtnText}>PICK UP</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  app: {
    flex: 1,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    backgroundColor: COLORS.background,
  },
  gateScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  gateHero: {
    alignItems: 'center',
    marginBottom: 18,
  },
  gateShieldIcon: {
    width: 68,
    height: 68,
    borderRadius: 24,
    backgroundColor: '#221526',
    borderWidth: 1,
    borderColor: '#592338',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  gateEyebrow: {
    color: COLORS.cyan,
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 1.4,
    marginBottom: 4,
  },
  gateTitle: {
    color: COLORS.white,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 2.5,
  },
  gateSubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 6,
    maxWidth: 340,
  },
  gateCard: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
    backgroundColor: '#151518',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0D0D10',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    marginBottom: 10,
    paddingRight: 8,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 13,
    paddingVertical: 10,
    color: COLORS.white,
    fontSize: 12,
  },
  eyeToggleBtn: {
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  serverStrip: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  serverStripLabel: {
    color: COLORS.muted,
    fontSize: 10.5,
    marginBottom: 6,
  },
  serverMiniInput: {
    backgroundColor: '#0D0D10',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    color: COLORS.cyan,
    fontSize: 11,
  },
  page: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 28 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: COLORS.background,
    zIndex: 10,
  },
  headerTitle: { color: COLORS.white, fontSize: 22, fontWeight: '900', letterSpacing: 2 },
  headerButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 21,
    padding: 17,
    marginBottom: 18,
  },
  eyebrow: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.8,
    marginBottom: 6,
  },
  welcomeName: { color: COLORS.white, fontSize: 20, fontWeight: '800', marginBottom: 3 },
  mutedText: { color: COLORS.muted, fontSize: 11, lineHeight: 16, marginTop: 3 },
  brandOrb: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: '#24203D',
    borderWidth: 1,
    borderColor: '#594080',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  waveBar: {
    width: 4,
    backgroundColor: COLORS.accent,
    marginHorizontal: 2,
    borderRadius: 2,
  },
  homeTogglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#211C31',
    borderRadius: 20,
    paddingHorizontal: 6,
    paddingVertical: 4,
    marginTop: 12,
    alignSelf: 'flex-start',
  },
  statusPillText: { fontSize: 10, fontWeight: '800', paddingRight: 6 },
  sosSection: { alignItems: 'center', paddingVertical: 14, marginBottom: 12 },
  sosEyebrow: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.8,
    marginBottom: 16,
  },
  sosButton: {
    width: 168,
    height: 168,
    borderRadius: 84,
    backgroundColor: '#e60000',
    borderWidth: 5,
    borderColor: 'rgba(255, 59, 48, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.red,
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 10,
    paddingHorizontal: 10,
  },
  sosButtonCountdown: {
    backgroundColor: '#9A5B0B',
    borderColor: COLORS.amber,
    shadowColor: COLORS.amber,
  },
  sosButtonTracking: {
    backgroundColor: '#092B38',
    borderColor: COLORS.cyan,
    shadowColor: COLORS.cyan,
  },
  sosTitle: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 1,
    marginTop: 2,
    textAlign: 'center',
  },
  sosSubtitle: {
    color: '#FFE8EF',
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.8,
    marginTop: 3,
    textAlign: 'center',
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#17142A',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    padding: 12,
    marginBottom: 20,
  },
  noticeText: { color: COLORS.white, fontSize: 11, lineHeight: 16, fontWeight: '600' },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 10,
  },
  sectionTitle: { color: '#BDB4CF', fontSize: 10, fontWeight: '900', letterSpacing: 1.6 },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 17,
  },
  metricCard: {
    width: '48.3%',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 13,
    marginBottom: 10,
  },
  metricIcon: { width: 37, height: 37, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  metricLabel: { color: COLORS.muted, fontSize: 10, marginTop: 9 },
  metricValue: { color: COLORS.white, fontSize: 12, fontWeight: '800', marginTop: 4 },
  panel: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 17,
    paddingHorizontal: 13,
    paddingVertical: 4,
    marginBottom: 19,
  },
  settingRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, gap: 10 },
  settingCopy: { flex: 1 },
  cardTitle: { color: COLORS.white, fontSize: 13, fontWeight: '700' },
  listIcon: {
    width: 41,
    height: 41,
    borderRadius: 13,
    backgroundColor: '#153441',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    padding: 12,
    marginBottom: 10,
  },
  activityTime: { color: COLORS.purple, fontSize: 9, fontWeight: '800', marginTop: 6 },
  profileHero: {
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    paddingVertical: 19,
    paddingHorizontal: 14,
    marginBottom: 22,
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: '#24203D',
    borderWidth: 2,
    borderColor: COLORS.purple,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  profileName: { color: COLORS.white, fontSize: 22, fontWeight: '900', marginBottom: 2 },
  authActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
  },
  authBtnGhost: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: '#1E1E24',
  },
  authBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  profileInfo: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 11 },
  separator: { height: 1, backgroundColor: COLORS.border, marginVertical: 2 },
  bottomBar: {
    flexDirection: 'row',
    backgroundColor: '#100D1C',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    paddingBottom: 12,
    paddingHorizontal: 4,
  },
  tabButton: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, paddingVertical: 4 },
  tabLabel: { color: COLORS.muted, fontSize: 8.5, fontWeight: '700' },
  tabLabelActive: { color: COLORS.accent },
  radarCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#091A23',
    borderWidth: 1,
    borderColor: '#153441',
    borderRadius: 20,
    padding: 15,
    marginBottom: 25,
  },
  radarContainer: { width: 50, height: 50, alignItems: 'center', justifyContent: 'center', marginRight: 15 },
  radarRing: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.cyan,
    opacity: 0.5,
  },
  radarIcon: { zIndex: 2 },
  radarTextContainer: { flex: 1 },
  radarTitle: { color: COLORS.cyan, fontSize: 14, fontWeight: '900', marginBottom: 4, letterSpacing: 0.5 },
  radarSubtitle: { color: COLORS.muted, fontSize: 12 },
  askAiBanner: {
    backgroundColor: '#121826',
    borderWidth: 1,
    borderColor: '#25334D',
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
  },
  askAiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  askAiBadgeText: {
    color: COLORS.cyan,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  askAiBannerSub: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 16,
  },
  quickChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  helpChip: {
    backgroundColor: '#1B172C',
    borderWidth: 1,
    borderColor: '#3A325C',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  helpChipText: {
    color: COLORS.cyan,
    fontSize: 10.5,
    fontWeight: '700',
  },
  chatList: {
    gap: 10,
    marginBottom: 14,
  },
  chatBubble: {
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
  },
  botBubble: {
    backgroundColor: COLORS.card,
    borderColor: COLORS.border,
  },
  userBubble: {
    backgroundColor: '#241B3B',
    borderColor: COLORS.purple,
  },
  chatSender: {
    color: COLORS.purple,
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 4,
  },
  chatText: {
    color: COLORS.white,
    fontSize: 12,
    lineHeight: 18,
  },
  chatInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chatInput: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 10,
    color: COLORS.white,
    fontSize: 12,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.purpleDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  authSwitchRow: {
    flexDirection: 'row',
    backgroundColor: '#0E0E12',
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
  },
  authTabPill: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 9 },
  authTabPillActive: { backgroundColor: COLORS.purpleDark },
  authTabPillText: { color: COLORS.muted, fontSize: 12, fontWeight: '700' },
  authTabPillTextActive: { color: '#FFFFFF' },
  authInput: {
    backgroundColor: '#0D0D10',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
    color: COLORS.white,
    fontSize: 12,
    marginBottom: 10,
  },
  authErrorText: { color: COLORS.red, fontSize: 11, marginBottom: 10 },
  authSubmitBtn: {
    backgroundColor: COLORS.accent,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  authSubmitText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  callPopupCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#151518',
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: COLORS.blue,
    padding: 22,
    alignItems: 'center',
  },
  callBadge: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: COLORS.blue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  callNumber: { color: '#FFFFFF', fontSize: 32, fontWeight: '900', letterSpacing: 1 },
  callTitle: {
    color: COLORS.cyan,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginTop: 4,
  },
  callSub: {
    color: COLORS.muted,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 10,
    marginBottom: 18,
  },
  popupActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  declineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#2C2C2E',
    paddingVertical: 12,
    borderRadius: 14,
  },
  answerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.green,
    paddingVertical: 12,
    borderRadius: 14,
  },
  popupBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
});