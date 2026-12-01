import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  MapPin,
  Clock,
  Umbrella,
  ShieldCheck,
  Droplet,
  Sun,
  Wind,
  Footprints,
  Bike,
  Activity,
  Navigation,
  Compass,
  ChevronDown,
  ChevronUp,
  X,
  CheckSquare,
  Square,
  Search,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  HeartHandshake,
  Plus,
  Edit2,
  Trash2,
  BellRing,
  Sparkles,
  ArrowUp,
  ArrowDown,
  RefreshCw,
} from 'lucide-react';
import type { LiveAirQualityState, HourlyForecastItem } from '../../types/openMeteo';
import type { TelemetryContext } from '../../services/geminiService';
import type { SavedPlace, AlertPreferences, UserPreferences } from '../../utils/personalization';
import { fetchLiveAirQuality } from '../../services/airQualityService';
import {
  saveUserPreferences,
  getPrimaryPlannedActivityFromInterests,
} from '../../utils/personalization';
import { getCPCBNAQICategory } from '../../utils/cpcbAqiCalculator';
import { getISTDateAndTime, getISTFutureDateIso, type SmartAlertDraft } from '../../utils/smartAlarm';
import { HealthWellbeingVisual } from '../visuals/SectionVisuals';
import { VayuIllustration, type VayuIllustrationKind } from '../visuals/VayuIllustrations';
import { VayuContextHint } from '../guide/VayuContextHint';

interface HealthAdvisorSectionProps {
  liveData: LiveAirQualityState | null;
  telemetryContext?: TelemetryContext;
  activeLocationName: string;
  activeCoordinates: [number, number];
  savedPlaces: SavedPlace[];
  preferences: UserPreferences;
  onPreferencesChange: (prefs: UserPreferences) => void;
  onOpenVayuChat: (initialQuestion: string) => void;
  onConvertChecklistToAlert?: (draft: SmartAlertDraft) => void;
  isDemoMode?: boolean;
}

type PlannedActivity =
  | 'walking'
  | 'jogging'
  | 'running'
  | 'cycling'
  | 'commuting'
  | 'travel'
  | 'outdoor'
  | 'custom';

type TimePreset = 'now' | 'morning' | 'afternoon' | 'evening' | 'night' | 'custom';

interface PrecautionItem {
  id: string;
  alertType: keyof AlertPreferences;
  title: string;
  shortAction: string;
  whyAdvice: string;
  severity: 'low' | 'moderate' | 'take-care';
  checklistLabel: string;
  icon: React.FC<{ className?: string }>;
}

interface PersonalChecklistItem {
  id: string;
  label: string;
}

const ACTIVITY_OPTIONS: Array<{
  id: PlannedActivity;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'walking', label: 'Walking', icon: Footprints },
  { id: 'jogging', label: 'Jogging', icon: Activity },
  { id: 'running', label: 'Running', icon: Activity },
  { id: 'cycling', label: 'Cycling', icon: Bike },
  { id: 'commuting', label: 'Commuting', icon: Navigation },
  { id: 'travel', label: 'Travel', icon: Compass },
  { id: 'outdoor', label: 'Outdoor activities', icon: Sun },
  { id: 'custom', label: 'Custom activity', icon: Edit2 },
];

const PrecautionIllustration: React.FC<{
  alertType: keyof AlertPreferences;
  severity: PrecautionItem['severity'];
}> = ({ alertType, severity }) => {
  if (alertType === 'rain') {
    return (
      <div className="w-14 h-14 rounded-2xl overflow-hidden flex-shrink-0 shadow-sm border border-[#074475]/20 bg-[#054A82] flex items-center justify-center">
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="14" fill="#054A82" />
          {/* Yellow umbrella top-left */}
          <path d="M10 22 C10 13, 28 13, 28 22 Z" fill="#FACC15" />
          <path d="M19 14 L19 30 C19 32.5, 16 32.5, 16 30" stroke="#FDE047" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          {/* Yellow rain jacket */}
          <path d="M35 16 C35 12, 47 12, 47 16 L54 27 L49 30 L47 24 L47 40 L35 40 L35 24 L33 30 L28 27 Z" fill="#FACC15" />
          <path d="M37 15 Q41 11 45 15" fill="#FDE047" />
          <line x1="41" y1="20" x2="41" y2="40" stroke="#CA8A04" strokeWidth="1.3" />
          {/* Closed umbrella & yellow boot */}
          <path d="M16 34 L21 49 L14 49 Z" fill="#EAB308" />
          <path d="M18 33 L18 52 C18 54, 15.5 54, 15.5 52" stroke="#FDE047" strokeWidth="1.5" fill="none" />
          <path d="M29 41 L35 41 L35 50 L41 50 L41 54 L29 54 Z" fill="#FACC15" />
          {/* Raindrops */}
          <circle cx="51" cy="44" r="1.4" fill="#E0F2FE" />
          <circle cx="48" cy="49" r="1.4" fill="#E0F2FE" />
          <circle cx="54" cy="49" r="1.4" fill="#E0F2FE" />
          <circle cx="51" cy="54" r="1.4" fill="#E0F2FE" />
        </svg>
      </div>
    );
  }

  if (alertType === 'pollution') {
    const gradId = `smogGrad-${severity}`;
    return (
      <div className="w-14 h-14 rounded-2xl overflow-hidden flex-shrink-0 shadow-sm border border-slate-500/30 bg-gradient-to-b from-[#94A3B8] to-[#525866] flex items-center justify-center">
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={severity === 'take-care' ? '#7F8A96' : '#94A3B8'} />
              <stop offset="100%" stopColor="#47505B" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" rx="14" fill={`url(#${gradId})`} />
          <rect x="0" y="50" width="64" height="14" fill="#3B424D" />
          {/* Runner with protective mask */}
          <circle cx="34" cy="15" r="4.5" fill="#E2C3A8" />
          <path d="M31 12 Q35 10 38 14 Q36 11 32 11 Z" fill="#334155" />
          {/* Mask over lower face */}
          <rect x="34" y="15.5" width="4.5" height="3" rx="1.2" fill="#F8FAFC" />
          {/* Torso + running arms/legs */}
          <path d="M30 22 L37 22 L35 35 L29 34 Z" fill="#334E68" />
          <path d="M36 24 L43 27 L45 23" stroke="#E2C3A8" strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M30 24 L25 30 L28 33" stroke="#E2C3A8" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M34 34 L39 42 L38 50" stroke="#E2C3A8" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M30 34 L25 43 L19 47" stroke="#E2C3A8" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M29 33 L35 34 L35 38 L28 37 Z" fill="#1E293B" />
        </svg>
      </div>
    );
  }

  if (alertType === 'heat') {
    return (
      <div className="w-14 h-14 rounded-2xl overflow-hidden flex-shrink-0 shadow-sm border border-amber-300/60 bg-gradient-to-br from-[#FDBA74] to-[#EA580C] flex items-center justify-center">
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="14" fill="#EA580C" />
          <circle cx="48" cy="16" r="9" fill="#FDE047" opacity="0.9" />
          {/* Insulated water flask */}
          <rect x="20" y="20" width="16" height="30" rx="5" fill="#F8FAFC" />
          <rect x="24" y="14" width="8" height="6" rx="2" fill="#0F4C5C" />
          <path d="M24 34 Q28 29 32 34 Q32 39 28 39 Q24 39 24 34 Z" fill="#38BDF8" />
        </svg>
      </div>
    );
  }

  if (alertType === 'uv') {
    return (
      <div className="w-14 h-14 rounded-2xl overflow-hidden flex-shrink-0 shadow-sm border border-amber-200 bg-gradient-to-b from-[#0EA5E9] to-[#0284C7] flex items-center justify-center">
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="14" fill="#0284C7" />
          <circle cx="32" cy="28" r="11" fill="#FDE047" />
          <g stroke="#FEF08A" strokeWidth="2.4" strokeLinecap="round">
            <line x1="32" y1="10" x2="32" y2="14" />
            <line x1="32" y1="42" x2="32" y2="46" />
            <line x1="14" y1="28" x2="18" y2="28" />
            <line x1="46" y1="28" x2="50" y2="28" />
            <line x1="19" y1="15" x2="22" y2="18" />
            <line x1="42" y1="38" x2="45" y2="41" />
            <line x1="45" y1="15" x2="42" y2="18" />
            <line x1="22" y1="38" x2="19" y2="41" />
          </g>
          <path d="M16 49 Q32 42 48 49" stroke="#E0F2FE" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  return (
    <div className="w-14 h-14 rounded-2xl overflow-hidden flex-shrink-0 shadow-sm border border-teal-atmospheric/30 bg-[#1B4958] flex items-center justify-center">
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <rect width="64" height="64" rx="14" fill="#1B4958" />
        <path d="M22 18 L42 18 L48 28 L43 32 L41 26 L41 48 L23 48 L23 26 L21 32 L16 28 Z" fill="#99CDD8" />
        <line x1="32" y1="18" x2="32" y2="48" stroke="#0F3A47" strokeWidth="1.6" />
        <path d="M12 16 Q22 13 30 16" stroke="#E0F2FE" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
    </div>
  );
};

function findForecastStepForDateTime(
  hourly: HourlyForecastItem[],
  targetDateIso: string,
  targetHour: number
): HourlyForecastItem | null {
  if (!hourly || hourly.length === 0) return null;

  let bestMatch: HourlyForecastItem | null = null;
  let smallestDiffMinutes = Infinity;
  const targetMs = new Date(
    `${targetDateIso}T${String(targetHour).padStart(2, '0')}:00:00+05:30`
  ).getTime();

  for (const h of hourly) {
    const stepMs = new Date(h.time).getTime();
    if (isNaN(stepMs)) continue;
    const diffMin = Math.abs(stepMs - targetMs) / 60000;
    if (diffMin < smallestDiffMinutes) {
      smallestDiffMinutes = diffMin;
      bestMatch = h;
    }
  }

  return smallestDiffMinutes <= 90 ? bestMatch : null;
}

export const HealthAdvisorSection: React.FC<HealthAdvisorSectionProps> = ({
  liveData,
  activeLocationName,
  activeCoordinates,
  savedPlaces,
  preferences,
  onPreferencesChange,
  onOpenVayuChat,
  onConvertChecklistToAlert,
  isDemoMode = false,
}) => {
  const istNow = getISTDateAndTime();
  const tomorrowIso = getISTFutureDateIso(1);
  const maxForecastIso = getISTFutureDateIso(2);

  const [activity, setActivity] = useState<PlannedActivity>(() =>
    getPrimaryPlannedActivityFromInterests(preferences.interests)
  );
  const [customActivityText, setCustomActivityText] = useState<string>('');
  const [isSensitiveGroup, setIsSensitiveGroup] = useState<boolean>(false);
  const [selectedDate, setSelectedDate] = useState<string>(istNow.dateIso);
  const [timePreset, setTimePreset] = useState<TimePreset>('now');
  const [customTime, setCustomTime] = useState<string>('17:30');

  const [customLocation, setCustomLocation] = useState<{
    name: string;
    coordinates: [number, number];
  } | null>(null);
  const [localTelemetry, setLocalTelemetry] = useState<LiveAirQualityState | null>(null);
  const [loadingLocation, setLoadingLocation] = useState<boolean>(false);

  // Location autocomplete search
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState<
    Array<{ name: string; fullName: string; coordinates: [number, number] }>
  >([]);

  // Expandable explanations, technical drawer & preferences
  const [showWhyVerdict, setShowWhyVerdict] = useState(false);
  const [showRawPollutants, setShowRawPollutants] = useState(false);
  const [expandedWhyIds, setExpandedWhyIds] = useState<Record<string, boolean>>({});
  const [dismissedIds, setDismissedIds] = useState<Record<string, boolean>>({});
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [showAlertPrefs, setShowAlertPrefs] = useState(false);

  // Personal items added right inside Health Advisory checklist
  const [personalItems, setPersonalItems] = useState<PersonalChecklistItem[]>([]);
  const [newPersonalText, setNewPersonalText] = useState('');
  const [editingPersonalId, setEditingPersonalId] = useState<string | null>(null);
  const [editingPersonalText, setEditingPersonalText] = useState('');

  // Best Time to Go forecast comparison state
  const [loadingBestTime, setLoadingBestTime] = useState(false);
  const [bestTimeError, setBestTimeError] = useState<string | null>(null);
  const [bestTimeData, setBestTimeData] = useState<{
    forecastAvailable: boolean;
    recommendedTime?: string;
    recommendedLabel?: string;
    estimatedAqi?: number | null;
    reason?: string;
    comparisonSlots?: Array<{
      timeValue: string;
      hourLabel: string;
      aqi: number | null;
      temperature: number | null;
      precipProb: number;
      suitability: string;
      note: string;
    }>;
  } | null>(null);

  // Fetch specific location forecast whenever customLocation changes
  useEffect(() => {
    if (!customLocation) {
      setLocalTelemetry(null);
      return;
    }
    let cancelled = false;
    setLoadingLocation(true);
    fetchLiveAirQuality(customLocation.coordinates[0], customLocation.coordinates[1])
      .then((res) => {
        if (!cancelled) setLocalTelemetry(res);
      })
      .catch(() => {
        if (!cancelled) setLocalTelemetry(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingLocation(false);
      });
    return () => {
      cancelled = true;
    };
  }, [customLocation]);

  // Specific location search via /api/routes/geocode
  useEffect(() => {
    const q = searchText.trim();
    if (!searchOpen || q.length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(() => {
      fetch(
        `/api/routes/geocode?q=${encodeURIComponent(q)}&lat=${activeCoordinates[0]}&lon=${activeCoordinates[1]}`
      )
        .then((r) => (r.ok ? r.json() : []))
        .then((data) => {
          if (Array.isArray(data)) setSearchResults(data.slice(0, 6));
        })
        .catch(() => {});
    }, 300);
    return () => clearTimeout(timer);
  }, [searchText, searchOpen, activeCoordinates]);

  const effectiveTelemetry = customLocation ? localTelemetry : liveData;
  const effectiveLocationLabel = customLocation ? customLocation.name : activeLocationName;
  const effectiveCoords = customLocation ? customLocation.coordinates : activeCoordinates;
  const hourly = effectiveTelemetry?.hourlyNext24h || [];

  const activityLabel =
    activity === 'custom'
      ? customActivityText.trim() || 'Custom Activity'
      : ACTIVITY_OPTIONS.find((a) => a.id === activity)?.label || 'Activity';

  // Resolve hour & display string cleanly
  const resolvedHourAndLabel = (() => {
    switch (timePreset) {
      case 'morning':
        return { hour: 8, timeHHMM: '08:00', display: 'Morning (8:00 AM)', isNow: false };
      case 'afternoon':
        return { hour: 14, timeHHMM: '14:00', display: 'Afternoon (2:00 PM)', isNow: false };
      case 'evening':
        return { hour: 18, timeHHMM: '17:30', display: 'Evening (5:30 PM)', isNow: false };
      case 'night':
        return { hour: 21, timeHHMM: '21:00', display: 'Night (9:00 PM)', isNow: false };
      case 'custom': {
        const [hhStr, mmStr] = customTime.split(':');
        const hNum = parseInt(hhStr, 10);
        const mNum = parseInt(mmStr, 10) || 0;
        const safeH = isNaN(hNum) ? 8 : Math.min(23, Math.max(0, hNum));
        const hhPad = String(safeH).padStart(2, '0');
        const mmPad = String(mNum).padStart(2, '0');
        const d = new Date(`2026-01-01T${hhPad}:${mmPad}:00`);
        const lbl = d.toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        });
        return {
          hour: mNum >= 30 ? Math.min(23, safeH + 1) : safeH,
          timeHHMM: `${hhPad}:${mmPad}`,
          display: lbl,
          isNow: false,
        };
      }
      case 'now':
      default: {
        const currentHourIst = Math.floor(istNow.totalMinutes / 60);
        return {
          hour: currentHourIst,
          timeHHMM: istNow.timeHHMM,
          display: 'Right Now',
          isNow: selectedDate === istNow.dateIso,
        };
      }
    }
  })();

  const selectedStep = resolvedHourAndLabel.isNow
    ? null
    : findForecastStepForDateTime(hourly, selectedDate, resolvedHourAndLabel.hour);

  const isForecastMissing =
    loadingLocation ||
    !effectiveTelemetry ||
    (!resolvedHourAndLabel.isNow && !selectedStep);

  // Extract telemetry strictly for selected location + time (never falls back to current AQI for future windows!)
  const currentAqi = isForecastMissing
    ? null
    : resolvedHourAndLabel.isNow
    ? effectiveTelemetry?.cpcbScientificResult?.aqi ?? effectiveTelemetry?.current?.us_aqi ?? null
    : selectedStep?.hourly_cpcb_subindex_proxy ?? selectedStep?.us_aqi ?? null;

  const aqiMeta = currentAqi != null ? getCPCBNAQICategory(currentAqi) : null;
  const aqiCategoryLabel = aqiMeta?.category ?? 'Unavailable';

  const currentPm25 = isForecastMissing
    ? null
    : resolvedHourAndLabel.isNow
    ? effectiveTelemetry?.current?.pm2_5
    : selectedStep?.pm2_5;
  const currentPm10 = isForecastMissing
    ? null
    : resolvedHourAndLabel.isNow
    ? effectiveTelemetry?.current?.pm10
    : selectedStep?.pm10;
  const currentO3 = isForecastMissing
    ? null
    : resolvedHourAndLabel.isNow
    ? effectiveTelemetry?.current?.ozone
    : selectedStep?.o3;
  const currentNo2 = isForecastMissing
    ? null
    : resolvedHourAndLabel.isNow
    ? effectiveTelemetry?.current?.nitrogen_dioxide
    : selectedStep?.no2;
  const currentSo2 = isForecastMissing
    ? null
    : resolvedHourAndLabel.isNow
    ? effectiveTelemetry?.current?.sulphur_dioxide
    : selectedStep?.so2;
  const currentCo = isForecastMissing
    ? null
    : resolvedHourAndLabel.isNow
    ? effectiveTelemetry?.current?.carbon_monoxide != null
      ? Math.round((effectiveTelemetry.current.carbon_monoxide / 1000) * 100) / 100
      : null
    : selectedStep?.co;

  const dominantPollutant = isForecastMissing
    ? 'Unavailable'
    : resolvedHourAndLabel.isNow
    ? effectiveTelemetry?.cpcbScientificResult?.dominantPollutantName || 'PM2.5'
    : selectedStep?.dominant_pollutant || 'PM2.5';

  const currentTemp = isForecastMissing
    ? null
    : resolvedHourAndLabel.isNow
    ? effectiveTelemetry?.current?.temperature
    : selectedStep?.temperature;
  const currentPrecipProb = isForecastMissing
    ? 0
    : selectedStep?.precipitation_probability ?? (hourly[0]?.precipitation_probability ?? 0);
  const currentPrecip = isForecastMissing
    ? 0
    : resolvedHourAndLabel.isNow
    ? effectiveTelemetry?.current?.precipitation ?? 0
    : selectedStep?.precipitation ?? 0;
  const currentUv = isForecastMissing
    ? null
    : resolvedHourAndLabel.isNow
    ? effectiveTelemetry?.current?.uv_index
    : selectedStep?.uv_index;
  const weatherDesc = isForecastMissing
    ? null
    : resolvedHourAndLabel.isNow
    ? effectiveTelemetry?.current?.weather_condition
    : selectedStep?.weather_text;

  // Multi-factor verdict computation
  const isHighIntensity = activity === 'jogging' || activity === 'running' || activity === 'cycling';
  const isRoadExposure = activity === 'commuting' || activity === 'cycling';
  const hasHeavyRain = currentPrecip > 1.5 || currentPrecipProb >= 65;
  const hasWarmStress = currentTemp != null && currentTemp >= 34;

  interface ActivityVerdict {
    status: string;
    tone: 'good' | 'suitable' | 'caution' | 'warning' | 'severe' | 'unavailable';
    plainEnglish: string;
    detailedWhy: string;
    activityTips: string[];
  }

  const getActivitySpecificTips = (aqiVal: number): string[] => {
    if (activity === 'walking') {
      return [
        aqiVal > 100
          ? 'Keep your walk shorter along tree-shaded lanes away from busy junctions.'
          : 'Great conditions for a comfortable neighborhood or park walk.',
        aqiVal > 120
          ? 'Consider carrying a particulate mask if walking beside heavy traffic.'
          : 'No breathing gear needed; focus on comfortable shoes and water.',
      ];
    }
    if (activity === 'jogging' || activity === 'running') {
      if (aqiVal > 150) {
        return [
          'Hard running sharply multiplies the air you breathe—switch to indoor stretching, treadmill, or yoga.',
          'Wait for early morning or late evening when particulates drop.',
        ];
      }
      if (aqiVal > 100) {
        return [
          'Keep pace conversational inside green park canopies rather than roadside tracks.',
          'Shorten intervals if you feel airway dryness or fatigue.',
        ];
      }
      return [
        'Steady breathing conditions are supportive for outdoor runs.',
        'Carry water and check shade if exercising after midday.',
      ];
    }
    if (activity === 'cycling') {
      return [
        'Wear your helmet and use front/rear lights—especially under overcast skies or mist.',
        aqiVal > 100
          ? 'Choose quieter inner routes via Clean Routes to cut roadside exhaust exposure.'
          : 'Main roads are relatively clear; side streets still offer fresher airflow.',
        ...(currentPm10 != null && currentPm10 > 100
          ? ['Wear wrap-around cycling glasses to shield eyes from coarse dust.']
          : []),
      ];
    }
    if (activity === 'commuting') {
      return [
        currentPrecipProb >= 35
          ? `Leave 10 minutes earlier with rain protection (${currentPrecipProb}% rain probability).`
          : 'Smooth commuting conditions expected along primary routes.',
        aqiVal > 120
          ? 'Keep windows rolled up in slow junctions or wear a snug N95 mask on two-wheelers.'
          : 'Light transit exposure; Metro or green corridors keep air fresh.',
      ];
    }
    return [
      aqiVal > 120
        ? `Plan ${activityLabel.toLowerCase()} with shorter outdoor blocks and shade breaks.`
        : `Conditions support relaxed ${activityLabel.toLowerCase()} around ${effectiveLocationLabel}.`,
      currentPrecipProb >= 35 || (currentUv ?? 0) >= 6
        ? 'Pack weather-appropriate protection (rain layer or UV sun gear).'
        : 'Light layers and drinking water are plenty.',
    ];
  };

  const verdict: ActivityVerdict = (() => {
    if (loadingLocation) {
      return {
        status: 'Loading forecast...',
        tone: 'unavailable',
        plainEnglish: `Fetching real-time air and weather data for ${effectiveLocationLabel}...`,
        detailedWhy: 'Retrieving live telemetry and 48-hour Open-Meteo predictions.',
        activityTips: ['Please wait a moment while live measurements load.'],
      };
    }

    if (isForecastMissing || currentAqi == null) {
      return {
        status: 'Forecast unavailable',
        tone: 'unavailable',
        plainEnglish: `Real forecast data is unavailable for ${effectiveLocationLabel} on ${selectedDate} at ${resolvedHourAndLabel.display}. Vayu Sethu never marks unverified conditions as safe.`,
        detailedWhy:
          'Hourly air-quality telemetry covers roughly the next 48 hours from the latest station & Open-Meteo sync.',
        activityTips: [
          'Select Today, Tomorrow, or a valid time within the 48-hour window.',
          'Check again once connection to live sensors is restored.',
        ],
      };
    }

    if (currentAqi > 300) {
      return {
        status: 'Consider indoor alternatives',
        tone: 'severe',
        plainEnglish: `Air quality around ${effectiveLocationLabel} is Severe (AQI ${currentAqi}). Outdoor ${activityLabel.toLowerCase()} carries high respiratory irritation right now—stay indoors when possible.`,
        detailedWhy: `${dominantPollutant} is at severe concentration. Deep breathing or prolonged outdoor time greatly increases particulate intake.`,
        activityTips: getActivitySpecificTips(currentAqi),
      };
    }

    if (currentAqi > 200) {
      return {
        status: isHighIntensity ? 'Avoid strenuous outdoor exercise' : 'Consider indoor alternatives',
        tone: 'severe',
        plainEnglish: `Air quality is Poor (AQI ${currentAqi}) at ${resolvedHourAndLabel.display}. Move strenuous ${activityLabel.toLowerCase()} indoors and wear a snug N95 mask for essential trips.`,
        detailedWhy: `Driven mainly by ${dominantPollutant}, particles can irritate lungs—especially when breathing rate rises during exercise.`,
        activityTips: getActivitySpecificTips(currentAqi),
      };
    }

    if (currentAqi > 150) {
      if (isHighIntensity || isSensitiveGroup) {
        return {
          status: 'Avoid strenuous outdoor exercise',
          tone: 'warning',
          plainEnglish: `Air quality is elevated (AQI ${currentAqi}) during this window. ${activityLabel} increases how quickly you breathe particulates in—consider an indoor workout or lower intensity.`,
          detailedWhy: `Elevated ${dominantPollutant} (${aqiCategoryLabel}) affects active lungs and sensitive airways first.`,
          activityTips: getActivitySpecificTips(currentAqi),
        };
      }
      return {
        status: 'Limit outdoor activity',
        tone: 'warning',
        plainEnglish: `Noticeable particulate buildup around ${effectiveLocationLabel} (AQI ${currentAqi}). Keep outdoor ${activityLabel.toLowerCase()} shorter and avoid heavy traffic corridors.`,
        detailedWhy: `Pollution is moderately high (${dominantPollutant}), raising roadside exposure.`,
        activityTips: getActivitySpecificTips(currentAqi),
      };
    }

    if (currentAqi > 100 || (isHighIntensity && (hasHeavyRain || hasWarmStress))) {
      return {
        status: isHighIntensity || isSensitiveGroup ? 'Limit outdoor activity' : 'Take precautions',
        tone: 'caution',
        plainEnglish:
          currentAqi > 100
            ? `Air quality is moderate (AQI ${currentAqi}) at ${resolvedHourAndLabel.display}. ${isHighIntensity ? 'Ease your pace and choose park greenery' : 'You can head out while taking basic roadside precautions'}.`
            : `Air is clean (AQI ${currentAqi}), though ${hasHeavyRain ? `${currentPrecipProb}% rain` : `${Math.round(currentTemp ?? 34)}°C heat`} warrants caution for ${activityLabel.toLowerCase()}.`,
        detailedWhy: `Primary pollutant: ${dominantPollutant}. Weather: ${weatherDesc || 'Available'}${currentTemp != null ? `, ${Math.round(currentTemp)}°C` : ''}.`,
        activityTips: getActivitySpecificTips(currentAqi),
      };
    }

    if (currentAqi > 50) {
      if (isSensitiveGroup && isHighIntensity) {
        return {
          status: 'Take precautions',
          tone: 'caution',
          plainEnglish: `Air is Satisfactory (AQI ${currentAqi}), but high-effort ${activityLabel.toLowerCase()} with sensitive breathing warrants gentle pacing away from dusty main roads.`,
          detailedWhy: `Sensitive airways react earlier to coarse dust and afternoon ozone fluctuations.`,
          activityTips: getActivitySpecificTips(currentAqi),
        };
      }
      return {
        status: 'Generally suitable',
        tone: 'suitable',
        plainEnglish: `Air quality looks comfortable around ${effectiveLocationLabel} at ${resolvedHourAndLabel.display} (AQI ${currentAqi} • ${aqiCategoryLabel}). A pleasant window for ${activityLabel.toLowerCase()}.`,
        detailedWhy: `Manageable ${dominantPollutant} levels paired with ${weatherDesc || 'calm conditions'}.`,
        activityTips: getActivitySpecificTips(currentAqi),
      };
    }

    return {
      status: 'Good conditions',
      tone: 'good',
      plainEnglish: `Fresh, clean air (AQI ${currentAqi} • Good) around ${effectiveLocationLabel} at ${resolvedHourAndLabel.display}. Enjoy open-air ${activityLabel.toLowerCase()} with peace of mind.`,
      detailedWhy: `All tracked pollutants are low and within healthy national thresholds.`,
      activityTips: getActivitySpecificTips(currentAqi),
    };
  })();

  const alertPrefs = preferences.alertPreferences || {
    pollution: true,
    rain: true,
    heat: true,
    uv: true,
    cold: true,
  };

  // Build strict data-backed precautions & checklist (no redundant walls of text)
  const recommendations: PrecautionItem[] = [];

  if (!isForecastMissing && alertPrefs.pollution && ((currentAqi != null && currentAqi > 100) || (currentPm25 != null && currentPm25 > 45))) {
    const isHigh = (currentAqi ?? 0) > 150 || (currentPm25 ?? 0) > 65;
    recommendations.push({
      id: 'rec-mask',
      alertType: 'pollution',
      title: isHigh ? 'Wear a well-fitting N95/FFP2 mask' : 'Carry a particulate mask for traffic stretches',
      shortAction: isRoadExposure
        ? 'Wear a snug mask along main roads and signals.'
        : 'Keep a mask handy if walking beside busy traffic.',
      whyAdvice: `AQI is ${currentAqi} (${aqiCategoryLabel}) with PM2.5 ~${currentPm25 ?? 'N/A'} µg/m³.`,
      severity: isHigh ? 'take-care' : 'moderate',
      checklistLabel: isHigh ? 'Well-fitting mask (N95 / FFP2)' : 'Carry a particulate mask',
      icon: Wind,
    });
  }

  if (!isForecastMissing && alertPrefs.pollution && currentO3 != null && currentO3 > 100 && isHighIntensity) {
    recommendations.push({
      id: 'rec-ozone',
      alertType: 'pollution',
      title: 'Lower exercise intensity or shift timing',
      shortAction: 'Peak afternoon ozone can irritate airways during fast breathing.',
      whyAdvice: `Ozone measures ${Math.round(currentO3)} µg/m³ around ${resolvedHourAndLabel.display}.`,
      severity: currentO3 > 168 ? 'take-care' : 'moderate',
      checklistLabel: 'Shorter, easier-paced session or indoor option',
      icon: Sparkles,
    });
  }

  if (!isForecastMissing && alertPrefs.rain && (currentPrecip > 0.2 || currentPrecipProb >= 35)) {
    recommendations.push({
      id: 'rec-umbrella',
      alertType: 'rain',
      title: 'Carry an umbrella or waterproof layer',
      shortAction: `Plan for showers (${currentPrecipProb}% probability) around ${resolvedHourAndLabel.display}.`,
      whyAdvice: `Weather forecast indicates ${weatherDesc || 'rain showers'} at ${effectiveLocationLabel}.`,
      severity: 'moderate',
      checklistLabel: 'Umbrella or rain jacket',
      icon: Umbrella,
    });
  }

  if (!isForecastMissing && alertPrefs.heat && ((currentTemp != null && currentTemp >= 28) || isHighIntensity)) {
    recommendations.push({
      id: 'rec-water',
      alertType: 'heat',
      title: 'Carry drinking water',
      shortAction:
        currentTemp != null && currentTemp >= 29
          ? `Warm air (${Math.round(currentTemp)}°C) makes steady hydration essential.`
          : `Stay hydrated throughout your ${activityLabel.toLowerCase()}.`,
      whyAdvice:
        currentTemp != null
          ? `Projected temperature is ${Math.round(currentTemp)}°C.`
          : 'Routine hydration support for outdoor movement.',
      severity: currentTemp != null && currentTemp >= 33 ? 'take-care' : 'low',
      checklistLabel: 'Carry water bottle',
      icon: Droplet,
    });
  }

  if (!isForecastMissing && alertPrefs.uv && currentUv != null && currentUv >= 5) {
    recommendations.push({
      id: 'rec-uv',
      alertType: 'uv',
      title: 'Sun & UV protection',
      shortAction: 'Use sunscreen, a sun hat, or UV sunglasses in open sun.',
      whyAdvice: `UV index reaches ${Math.round(currentUv)} at ${resolvedHourAndLabel.display}.`,
      severity: 'moderate',
      checklistLabel: 'Sunscreen & cap / sunglasses',
      icon: Sun,
    });
  }

  if (!isForecastMissing && alertPrefs.cold && currentTemp != null && currentTemp <= 19) {
    recommendations.push({
      id: 'rec-jacket',
      alertType: 'cold',
      title: 'Carry a light windbreaker',
      shortAction: 'Cool breeze expected—add a breathable outer layer.',
      whyAdvice: `Temperature is around ${Math.round(currentTemp)}°C.`,
      severity: 'low',
      checklistLabel: 'Light jacket / windbreaker',
      icon: Wind,
    });
  }

  const visibleRecommendations = recommendations.filter((r) => !dismissedIds[r.id]);

  // Combined dynamic + activity + personal checklist
  const dynamicChecklistItems: Array<{ id: string; label: string; kind: 'advisory' | 'personal' }> = [
    ...visibleRecommendations.map((r) => ({
      id: r.id,
      label: r.checklistLabel,
      kind: 'advisory' as const,
    })),
    ...(activity === 'cycling'
      ? [{ id: 'act-helmet', label: 'Helmet & front/rear lights', kind: 'advisory' as const }]
      : []),
    ...(activity === 'walking' || activity === 'jogging' || activity === 'running'
      ? [{ id: 'act-shoes', label: 'Comfortable athletic footwear', kind: 'advisory' as const }]
      : []),
    ...personalItems.map((p) => ({
      id: p.id,
      label: p.label,
      kind: 'personal' as const,
    })),
  ];

  const handleAddPersonalChecklist = () => {
    const trimmed = newPersonalText.trim();
    if (!trimmed) return;
    setPersonalItems((prev) => [...prev, { id: `pers-${Date.now()}`, label: trimmed }]);
    setNewPersonalText('');
  };

  const handleMovePersonalItem = (id: string, dir: -1 | 1) => {
    setPersonalItems((prev) => {
      const idx = prev.findIndex((p) => p.id === id);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const bestTimeReqIdRef = useRef<number>(0);
  const bestTimeAbortRef = useRef<AbortController | null>(null);
  const telemetryTimestamp = effectiveTelemetry?.retrievedAt
    ? new Date(effectiveTelemetry.retrievedAt).getTime()
    : 0;

  const handleEvaluateBestTime = useCallback(async () => {
    const reqId = ++bestTimeReqIdRef.current;
    if (bestTimeAbortRef.current) {
      bestTimeAbortRef.current.abort();
    }
    const controller = new AbortController();
    bestTimeAbortRef.current = controller;

    setLoadingBestTime(true);
    setBestTimeError(null);

    if (isDemoMode) {
      const slots = (effectiveTelemetry?.hourlyNext24h || []).filter((_, i) => i % 4 === 0).slice(0, 4);
      if (reqId !== bestTimeReqIdRef.current) return;
      if (slots.length === 0) {
        setBestTimeData({ forecastAvailable: false, reason: 'Demo forecast timeline unavailable.' });
      } else {
        const sorted = [...slots].sort(
          (a, b) => (a.hourly_cpcb_subindex_proxy ?? 100) - (b.hourly_cpcb_subindex_proxy ?? 100)
        );
        const best = sorted[0];
        const hh = String(new Date(best.time).getHours()).padStart(2, '0');
        setBestTimeData({
          forecastAvailable: true,
          recommendedTime: `${hh}:00`,
          recommendedLabel: best.hourLabel,
          estimatedAqi: best.hourly_cpcb_subindex_proxy ?? best.us_aqi,
          reason: `Demo scenario comparison picks ${best.hourLabel} (AQI ~${best.hourly_cpcb_subindex_proxy ?? 'N/A'}, ${Math.round(best.temperature ?? 24)}°C).`,
          comparisonSlots: slots.map((s) => {
            const sHh = String(new Date(s.time).getHours()).padStart(2, '0');
            const sAqi = s.hourly_cpcb_subindex_proxy ?? s.us_aqi ?? 100;
            return {
              timeValue: `${sHh}:00`,
              hourLabel: s.hourLabel,
              aqi: sAqi,
              temperature: s.temperature != null ? Math.round(s.temperature) : null,
              precipProb: s.precipitation_probability ?? 0,
              suitability: s.hourLabel === best.hourLabel ? 'Better conditions (Best)' : sAqi > 150 ? 'More precautions' : 'Generally suitable',
              note: `AQI ~${sAqi} • ${Math.round(s.temperature ?? 24)}°C • ${s.precipitation_probability ?? 0}% rain`,
            };
          }),
        });
      }
      setLoadingBestTime(false);
      return;
    }

    try {
      const res = await fetch('/api/alarm/best-time', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          coordinates: effectiveCoords,
          locationName: effectiveLocationLabel,
          activityType: activityLabel,
          date: selectedDate,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (reqId === bestTimeReqIdRef.current && !controller.signal.aborted) {
        setBestTimeData(json);
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (reqId === bestTimeReqIdRef.current) {
        setBestTimeError('Could not retrieve forecast time comparison right now. Please try again.');
      }
    } finally {
      if (reqId === bestTimeReqIdRef.current) {
        setLoadingBestTime(false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveCoords[0], effectiveCoords[1], effectiveLocationLabel, activityLabel, selectedDate, isDemoMode, telemetryTimestamp]);

  // Debounced auto-refresh of Best Time comparison without unmounting the existing card
  useEffect(() => {
    const timer = setTimeout(() => {
      void handleEvaluateBestTime();
    }, 280);
    return () => {
      clearTimeout(timer);
      if (bestTimeAbortRef.current) {
        bestTimeAbortRef.current.abort();
      }
    };
  }, [handleEvaluateBestTime]);

  const buildChecklistTransferItems = () => {
    const anyChecked = dynamicChecklistItems.some((item) => checkedItems[item.id]);
    return (
      anyChecked
        ? dynamicChecklistItems.filter((item) => checkedItems[item.id])
        : dynamicChecklistItems
    ).map((item) => ({
      text: item.label,
      checked: false,
      source: item.kind === 'personal' ? ('personal' as const) : ('ai' as const),
    }));
  };

  const handleTransferToSmartAlerts = () => {
    if (!onConvertChecklistToAlert) return;
    onConvertChecklistToAlert({
      title: `${activityLabel} at ${effectiveLocationLabel}`,
      activity: activityLabel,
      locationName: effectiveLocationLabel,
      locationFullName: effectiveLocationLabel,
      coordinates: effectiveCoords,
      date: selectedDate,
      time: resolvedHourAndLabel.timeHHMM,
      checklistItems: buildChecklistTransferItems(),
    });
  };

  const handleTransferBestTimeToSmartAlerts = () => {
    if (!onConvertChecklistToAlert || !bestTimeData?.recommendedTime) return;
    onConvertChecklistToAlert({
      title: `${activityLabel} (Best Time) at ${effectiveLocationLabel}`,
      activity: activityLabel,
      locationName: effectiveLocationLabel,
      locationFullName: effectiveLocationLabel,
      coordinates: effectiveCoords,
      date: selectedDate,
      time: bestTimeData.recommendedTime,
      checklistItems: buildChecklistTransferItems(),
    });
  };

  const toggleAlertType = (key: keyof AlertPreferences) => {
    const updatedPrefs: UserPreferences = {
      ...preferences,
      alertPreferences: {
        ...alertPrefs,
        [key]: !alertPrefs[key],
      },
    };
    saveUserPreferences(updatedPrefs);
    onPreferencesChange(updatedPrefs);
  };

  const toneBadgeClasses: Record<ActivityVerdict['tone'], string> = {
    good: 'bg-emerald-50 text-emerald-900 border-emerald-200',
    suitable: 'bg-teal-mist text-teal-deep border-teal-blueGrey',
    caution: 'bg-amber-50 text-amber-950 border-amber-200',
    warning: 'bg-orange-50 text-orange-950 border-orange-300',
    severe: 'bg-rose-50 text-rose-950 border-rose-300',
    unavailable: 'bg-teal-cloudWhite text-teal-storm border-teal-blueGrey/60',
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-8">
      <VayuContextHint
        hintId="health-advisory-guide"
        title="How Health Advisory helps you plan safely"
        message="Pick an activity, place, and time to get plain-English suitability, visual precautions, Best Time comparisons, and a ready checklist."
        learnMorePrompt={`What do an AQI of ${currentAqi ?? 'moderate'} and ${dominantPollutant} mean for ${activityLabel.toLowerCase()}?`}
        onAskVayu={onOpenVayuChat}
      />

      {/* 1. CLEAN VISUAL STATUS HERO */}
      <section className="p-6 sm:p-8 rounded-3xl bg-white border border-teal-blueGrey/50 shadow-nature flex flex-col md:flex-row md:items-start justify-between gap-6">
        <div className="space-y-4 flex-1 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <VayuIllustration
              kind={
                (['walking', 'running', 'cycling', 'commuting', 'travel', 'outdoor'].includes(activity)
                  ? activity
                  : activity === 'jogging'
                  ? 'running'
                  : 'outdoor') as VayuIllustrationKind
              }
              className="w-10 h-10 rounded-xl flex-shrink-0"
            />
            <span
              className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold border ${toneBadgeClasses[verdict.tone]}`}
            >
              {verdict.tone === 'good' || verdict.tone === 'suitable' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-700" />
              )}
              <span>{verdict.status}</span>
            </span>

            <span className="text-xs font-medium text-teal-storm">
              {activityLabel} • {effectiveLocationLabel} •{' '}
              {selectedDate === istNow.dateIso
                ? 'Today'
                : selectedDate === tomorrowIso
                ? 'Tomorrow'
                : selectedDate}{' '}
              ({resolvedHourAndLabel.display})
            </span>
          </div>

          <div className="flex items-baseline gap-4 flex-wrap">
            <span
              className="text-5xl sm:text-6xl font-serif font-light text-teal-deep leading-none"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              {currentAqi ?? '—'}
            </span>
            <div>
              <div className="text-sm font-bold text-teal-deep">
                AQI •{' '}
                <span style={{ color: aqiMeta?.color || '#496779' }}>{aqiCategoryLabel}</span>
              </div>
              <div className="text-xs text-teal-storm mt-0.5">
                {weatherDesc || 'Weather unavailable'}
                {currentTemp != null ? ` • ${Math.round(currentTemp)}°C` : ''} • Main factor:{' '}
                <strong className="text-teal-deep">{dominantPollutant}</strong>
              </div>
            </div>
          </div>

          <p className="text-base sm:text-lg text-teal-deep leading-relaxed">
            {verdict.plainEnglish}
          </p>

          {/* Activity-specific actionable tips */}
          <ul className="space-y-1.5 pt-1">
            {verdict.activityTips.map((tip, i) => (
              <li key={i} className="flex items-start gap-2 text-xs sm:text-sm text-teal-storm">
                <span className="text-teal-ocean font-bold">•</span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>

          {/* Expandable simple "Why?" & optional technical numbers */}
          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-teal-mist">
            <button
              type="button"
              onClick={() => setShowWhyVerdict(!showWhyVerdict)}
              className="text-xs font-semibold text-teal-deep hover:underline inline-flex items-center gap-1"
            >
              {showWhyVerdict ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
              <span>Why this status?</span>
            </button>

            {!isForecastMissing && (
              <button
                type="button"
                onClick={() => setShowRawPollutants(!showRawPollutants)}
                className="text-xs font-semibold text-teal-storm hover:text-teal-deep underline"
              >
                {showRawPollutants ? 'Hide detailed readings' : 'Show detailed pollutant values'}
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                onOpenVayuChat(
                  `Give me simple personalized health precautions for ${activityLabel} in ${effectiveLocationLabel} at ${resolvedHourAndLabel.display} (Forecast AQI: ${currentAqi ?? 'Unavailable'}, ${aqiCategoryLabel}).`
                )
              }
              className="text-xs font-bold text-teal-ocean hover:text-teal-deep inline-flex items-center gap-1 ml-auto"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ask Vayu AI</span>
            </button>
          </div>

          {showWhyVerdict && (
            <div className="p-3.5 rounded-2xl bg-teal-mist/70 border border-teal-blueGrey/40 text-xs sm:text-sm text-teal-deep">
              {verdict.detailedWhy}
            </div>
          )}

          {showRawPollutants && !isForecastMissing && (
            <div className="p-3.5 rounded-2xl bg-teal-cloudWhite border border-teal-blueGrey/40 grid grid-cols-3 sm:grid-cols-6 gap-2 text-[11px] font-mono text-teal-storm">
              <div>
                PM2.5: <strong className="text-teal-deep">{currentPm25 ?? '—'}</strong>
              </div>
              <div>
                PM10: <strong className="text-teal-deep">{currentPm10 ?? '—'}</strong>
              </div>
              <div>
                O₃: <strong className="text-teal-deep">{currentO3 ?? '—'}</strong>
              </div>
              <div>
                NO₂: <strong className="text-teal-deep">{currentNo2 ?? '—'}</strong>
              </div>
              <div>
                SO₂: <strong className="text-teal-deep">{currentSo2 ?? '—'}</strong>
              </div>
              <div>
                CO: <strong className="text-teal-deep">{currentCo ?? '—'}</strong>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col items-end gap-2 flex-shrink-0">
          <HealthWellbeingVisual className="w-28 h-24 hidden sm:block" />
          <span className="text-[10px] font-mono text-teal-storm text-right max-w-[180px]">
            {resolvedHourAndLabel.isNow && effectiveTelemetry?.isModelled === false
              ? `Source: ${effectiveTelemetry.nearestPhysicalStation?.name} (Physical CPCB)`
              : 'Source: Open-Meteo Forecast (CAMS Grid)'}
          </span>
        </div>
      </section>

      {/* 2. ACTIVITY, LOCATION, DATE & TIME CONTROLS */}
      <section className="p-5 sm:p-6 rounded-3xl bg-white border border-teal-blueGrey/50 shadow-nature-sm space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Activity selector */}
          <div className="lg:col-span-6 space-y-2.5">
            <label className="text-xs font-bold uppercase tracking-wider text-teal-deep font-mono block">
              1. Activity
            </label>
            <div className="flex flex-wrap gap-2">
              {ACTIVITY_OPTIONS.map((item) => {
                const Icon = item.icon;
                const active = activity === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActivity(item.id)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all touch-manipulation ${
                      active
                        ? 'bg-teal-deep text-white border-teal-deep shadow-sm'
                        : 'bg-teal-cloudWhite text-teal-deep border-teal-blueGrey/40 hover:border-teal-atmospheric'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {activity === 'custom' && (
              <input
                type="text"
                value={customActivityText}
                onChange={(e) => setCustomActivityText(e.target.value)}
                placeholder="Type your activity (e.g. Dog walking, Tennis, Gardening)..."
                className="w-full px-3 py-2 rounded-xl border border-teal-deep bg-white text-xs text-teal-deep font-medium"
              />
            )}

            <label className="inline-flex items-center gap-2 text-xs text-teal-deep pt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isSensitiveGroup}
                onChange={(e) => setIsSensitiveGroup(e.target.checked)}
                className="accent-[#073B4C] w-4 h-4"
              />
              <HeartHandshake className="w-3.5 h-3.5 text-teal-atmospheric" />
              <span className="font-medium">Sensitive breathing (asthma, seniors, kids)</span>
            </label>
          </div>

          {/* Location selector */}
          <div className="lg:col-span-3 space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-teal-deep font-mono block">
              2. Location
            </label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setSearchOpen(!searchOpen)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-teal-cloudWhite border border-teal-blueGrey/50 text-left text-xs sm:text-sm font-semibold text-teal-deep flex items-center justify-between gap-2 hover:border-teal-deep"
              >
                <span className="flex items-center gap-2 truncate">
                  <MapPin className="w-4 h-4 text-teal-atmospheric flex-shrink-0" />
                  <span className="truncate">
                    {loadingLocation ? 'Updating location...' : effectiveLocationLabel}
                  </span>
                </span>
                <ChevronDown className="w-4 h-4 text-teal-storm flex-shrink-0" />
              </button>

              {searchOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setSearchOpen(false)} />
                  <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-teal-blueGrey/60 rounded-2xl shadow-nature-lg p-2 z-30 space-y-1.5 max-h-72 overflow-y-auto">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-teal-storm absolute left-2.5 top-2.5" />
                      <input
                        type="text"
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        placeholder="Search any park, street, college..."
                        className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-teal-blueGrey/50 text-xs focus:outline-none focus:ring-1 focus:ring-teal-deep"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomLocation(null);
                        setSearchOpen(false);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold text-teal-deep hover:bg-teal-mist/50"
                    >
                      📍 Current Location ({activeLocationName})
                    </button>
                    {savedPlaces.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setCustomLocation({ name: p.name, coordinates: p.coordinates });
                          setSearchOpen(false);
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-teal-storm hover:bg-teal-mist/50 hover:text-teal-deep truncate block"
                      >
                        {p.name}
                      </button>
                    ))}
                    {searchResults.map((res, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setCustomLocation({ name: res.name, coordinates: res.coordinates });
                          setSearchText('');
                          setSearchOpen(false);
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-teal-deep hover:bg-teal-mist/50 border-t border-teal-mist truncate block"
                      >
                        {res.name} — <span className="text-teal-storm">{res.fullName}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Date & Time Window */}
          <div className="lg:col-span-3 space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-teal-deep font-mono block">
              3. Date &amp; Time
            </label>

            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-teal-atmospheric absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="date"
                min={istNow.dateIso}
                max={maxForecastIso}
                value={selectedDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedDate(val);
                  if (val !== istNow.dateIso && timePreset === 'now') {
                    setTimePreset('morning');
                  }
                }}
                className="w-full pl-8 pr-2.5 py-2 rounded-xl border border-teal-blueGrey/50 bg-teal-cloudWhite text-xs font-bold text-teal-deep"
              />
            </div>

            <div className="relative">
              <Clock className="w-3.5 h-3.5 text-teal-atmospheric absolute left-3 top-2.5 pointer-events-none" />
              <select
                value={timePreset}
                onChange={(e) => setTimePreset(e.target.value as TimePreset)}
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-teal-cloudWhite border border-teal-blueGrey/50 text-xs font-semibold text-teal-deep"
              >
                {selectedDate === istNow.dateIso && <option value="now">Right Now</option>}
                <option value="morning">Morning (8:00 AM)</option>
                <option value="afternoon">Afternoon (2:00 PM)</option>
                <option value="evening">Evening (5:30 PM)</option>
                <option value="night">Night (9:00 PM)</option>
                <option value="custom">Exact Time...</option>
              </select>
            </div>

            {timePreset === 'custom' && (
              <input
                type="time"
                value={customTime}
                onChange={(e) => setCustomTime(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-teal-deep bg-white text-xs font-mono font-bold text-teal-deep"
              />
            )}
          </div>
        </div>

        {/* Toggle precaution filters & Best Time comparison */}
        <div className="pt-2 border-t border-teal-mist flex items-center justify-between flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setShowAlertPrefs(!showAlertPrefs)}
            className="text-xs font-semibold text-teal-deep hover:underline flex items-center gap-1.5"
          >
            <Sliders className="w-3.5 h-3.5 text-teal-atmospheric" />
            <span>
              {showAlertPrefs
                ? 'Hide precaution preferences'
                : 'Customize precaution categories'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleEvaluateBestTime}
            disabled={loadingBestTime}
            className="px-4 py-2 rounded-xl bg-teal-mist border border-teal-atmospheric/50 text-teal-deep text-xs font-bold hover:bg-teal-blueGrey/40 inline-flex items-center gap-1.5 transition-colors"
          >
            {loadingBestTime ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-teal-ocean" />
            )}
            <span>Find Best Time to Go</span>
          </button>
        </div>

        {bestTimeError && (
          <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            {bestTimeError}
          </div>
        )}

        {bestTimeData && (
          <div className="p-5 sm:p-6 rounded-3xl bg-white border border-teal-blueGrey/50 shadow-nature-sm space-y-4">
            {!bestTimeData.forecastAvailable ? (
              <p className="text-xs text-teal-storm">
                {bestTimeData.reason || 'Forecast unavailable to compare time slots.'}
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h4 className="text-base sm:text-lg font-bold font-serif text-teal-deep">
                      Best time for your {activityLabel.toLowerCase()}
                    </h4>
                    <p className="text-xs text-teal-storm mt-0.5">
                      {bestTimeData.reason}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {bestTimeData.recommendedTime && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomTime(bestTimeData.recommendedTime!);
                          setTimePreset('custom');
                        }}
                        className="px-3.5 py-2 rounded-xl bg-teal-deep text-white text-xs font-bold hover:bg-teal-ocean transition-colors"
                      >
                        Use {bestTimeData.recommendedLabel}
                      </button>
                    )}
                    {onConvertChecklistToAlert && bestTimeData.recommendedTime && (
                      <button
                        type="button"
                        onClick={handleTransferBestTimeToSmartAlerts}
                        className="px-3.5 py-2 rounded-xl bg-teal-mist border border-teal-atmospheric/40 text-teal-deep text-xs font-bold hover:bg-teal-blueGrey/40 inline-flex items-center gap-1.5 transition-colors"
                      >
                        <BellRing className="w-3.5 h-3.5" />
                        <span>Transfer to Smart Alerts</span>
                      </button>
                    )}
                  </div>
                </div>

                {bestTimeData.comparisonSlots && bestTimeData.comparisonSlots.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {bestTimeData.comparisonSlots.map((slot) => {
                      const isBest = slot.suitability.includes('Best');
                      const isMorePrecautions = slot.suitability === 'More precautions';
                      const isSelectedSlot = timePreset === 'custom' && customTime === slot.timeValue;
                      return (
                        <button
                          key={slot.timeValue}
                          type="button"
                          onClick={() => {
                            setCustomTime(slot.timeValue);
                            setTimePreset('custom');
                          }}
                          className={`p-4 rounded-2xl border text-left transition-all ${
                            isSelectedSlot
                              ? 'ring-2 ring-teal-deep shadow-md ' +
                                (isBest
                                  ? 'bg-[#EBF5EE] border-teal-deep'
                                  : isMorePrecautions
                                  ? 'bg-[#F7EFE2] border-teal-deep'
                                  : 'bg-teal-cloudWhite border-teal-deep')
                              : isBest
                              ? 'bg-[#EBF5EE] border-emerald-300/80 ring-1 ring-emerald-500/30 shadow-sm'
                              : isMorePrecautions
                              ? 'bg-[#F7EFE2] border-amber-300/80 hover:border-amber-400'
                              : 'bg-teal-cloudWhite border-teal-blueGrey/40 hover:border-teal-atmospheric'
                          }`}
                        >
                          <div className="text-lg font-bold font-serif text-teal-deep">
                            {slot.hourLabel}
                          </div>
                          <div
                            className={`text-xs font-bold mt-1 ${
                              isBest
                                ? 'text-emerald-950'
                                : isMorePrecautions
                                ? 'text-amber-950'
                                : 'text-teal-deep'
                            }`}
                          >
                            {isBest ? 'Better conditions' : slot.suitability}
                          </div>
                          <div
                            className={`text-[11px] mt-1 leading-snug ${
                              isBest
                                ? 'text-emerald-800'
                                : isMorePrecautions
                                ? 'text-amber-800'
                                : 'text-teal-storm'
                            }`}
                          >
                            {slot.note}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <p className="text-[11px] text-teal-storm">
                  Compare forecast conditions at the actual selected location, not generic city-level conditions.
                </p>
              </>
            )}
          </div>
        )}

        {showAlertPrefs && (
          <div className="flex flex-wrap gap-2 pt-1">
            {[
              { key: 'pollution', label: 'Air & Masks' },
              { key: 'rain', label: 'Rain & Umbrellas' },
              { key: 'heat', label: 'Water & Warmth' },
              { key: 'uv', label: 'Sun / UV' },
              { key: 'cold', label: 'Cool Layers' },
            ].map((pref) => {
              const k = pref.key as keyof AlertPreferences;
              const active = alertPrefs[k];
              return (
                <button
                  key={pref.key}
                  type="button"
                  onClick={() => toggleAlertType(k)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                    active
                      ? 'bg-teal-deep text-white border-teal-deep'
                      : 'bg-white text-teal-storm border-teal-blueGrey/60'
                  }`}
                >
                  {active ? '✓ ' : '+ '}
                  {pref.label}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. PRECAUTIONS + INTERACTIVE PERSONAL CHECKLIST WITH SMART ALERT CONVERSION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Visual Condition-Backed Precautions */}
        <div className="lg:col-span-6 space-y-3">
          <h3 className="text-base sm:text-lg font-bold font-serif text-teal-deep">
            Condition-Backed Precautions
          </h3>

          {visibleRecommendations.length === 0 ? (
            <div className="p-6 rounded-3xl bg-white border border-teal-blueGrey/40 shadow-nature-sm flex items-start gap-4">
              <div className="w-11 h-11 rounded-2xl bg-teal-mist text-teal-deep flex items-center justify-center flex-shrink-0">
                {loadingLocation ? (
                  <RefreshCw className="w-5 h-5 animate-spin" />
                ) : (
                  <ShieldCheck className="w-6 h-6" />
                )}
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-base text-teal-deep">
                  {loadingLocation
                    ? `Updating forecast for ${effectiveLocationLabel}...`
                    : isForecastMissing
                    ? 'Cannot assess precautions without forecast'
                    : 'No extra weather or air gear triggered'}
                </h4>
                <p className="text-xs sm:text-sm text-teal-storm leading-relaxed">
                  {loadingLocation
                    ? 'Retrieving hyperlocal CPCB and Open-Meteo conditions for this location.'
                    : isForecastMissing
                    ? 'Missing forecast readings are never treated as safe. Select a valid date/time within 48 hours.'
                    : `No elevated particles, rain, extreme temperatures, or high UV alerts detected for ${effectiveLocationLabel} at ${resolvedHourAndLabel.display}.`}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {visibleRecommendations.map((rec) => {
                const isExpanded = Boolean(expandedWhyIds[rec.id]);
                return (
                  <div
                    key={rec.id}
                    className="p-4 sm:p-5 rounded-3xl bg-white border border-teal-blueGrey/40 shadow-nature-sm space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5">
                        <PrecautionIllustration alertType={rec.alertType} severity={rec.severity} />
                        <div>
                          <h4 className="text-sm sm:text-base font-bold text-teal-deep">
                            {rec.title}
                          </h4>
                          <p className="text-xs sm:text-sm text-teal-storm mt-0.5 leading-relaxed">
                            {rec.shortAction}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setDismissedIds((prev) => ({ ...prev, [rec.id]: true }))
                        }
                        aria-label="Dismiss precaution"
                        className="p-1 text-teal-storm hover:text-teal-deep"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-teal-mist text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedWhyIds((prev) => ({ ...prev, [rec.id]: !isExpanded }))
                        }
                        className="font-semibold text-teal-deep hover:underline inline-flex items-center gap-1"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                        <span>Why?</span>
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="p-3 rounded-2xl bg-teal-cloudWhite border border-teal-mist text-xs text-teal-deep">
                        {rec.whyAdvice}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Personalized Checklist + Add/Edit/Remove + Convert to Smart Alert */}
        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base sm:text-lg font-bold font-serif text-teal-deep">
              Your Outing Checklist
            </h3>
            {onConvertChecklistToAlert && (
              <button
                type="button"
                onClick={handleTransferToSmartAlerts}
                className="px-3.5 py-2 rounded-xl bg-teal-deep text-white text-xs font-bold hover:bg-teal-ocean shadow-sm inline-flex items-center gap-1.5 transition-colors"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>Convert to Smart Alert</span>
              </button>
            )}
          </div>

          <div className="p-5 rounded-3xl bg-white border border-teal-blueGrey/40 shadow-nature-sm space-y-3">
            <p className="text-xs text-teal-storm">
              Tailored for <strong>{activityLabel}</strong> at{' '}
              <strong>{effectiveLocationLabel}</strong> ({resolvedHourAndLabel.display}):
            </p>

            <div className="space-y-2">
              {dynamicChecklistItems.length === 0 ? (
                <p className="text-xs text-teal-storm italic py-2">
                  Add any personal items you want to bring below.
                </p>
              ) : (
                dynamicChecklistItems.map((item) => {
                  const isChecked = Boolean(checkedItems[item.id]);
                  const isEditing = editingPersonalId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`p-3 rounded-2xl border flex items-center justify-between gap-2 transition-colors ${
                        isChecked
                          ? 'bg-teal-cloudWhite border-teal-mist text-teal-storm'
                          : 'bg-white border-teal-blueGrey/40 text-teal-deep'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 flex-1 min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            setCheckedItems((prev) => ({ ...prev, [item.id]: !isChecked }))
                          }
                          className="flex-shrink-0 text-teal-deep"
                        >
                          {isChecked ? (
                            <CheckSquare className="w-4 h-4" />
                          ) : (
                            <Square className="w-4 h-4 text-teal-atmospheric" />
                          )}
                        </button>

                        {isEditing ? (
                          <div className="flex items-center gap-1.5 flex-1">
                            <input
                              type="text"
                              value={editingPersonalText}
                              onChange={(e) => setEditingPersonalText(e.target.value)}
                              className="flex-1 px-2 py-1 rounded-lg border border-teal-deep text-xs text-teal-deep"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (editingPersonalText.trim()) {
                                  setPersonalItems((prev) =>
                                    prev.map((p) =>
                                      p.id === item.id
                                        ? { ...p, label: editingPersonalText.trim() }
                                        : p
                                    )
                                  );
                                }
                                setEditingPersonalId(null);
                              }}
                              className="px-2 py-1 rounded-lg bg-teal-deep text-white text-[11px] font-bold"
                            >
                              Save
                            </button>
                          </div>
                        ) : (
                          <span
                            className={`text-xs sm:text-sm font-medium truncate ${
                              isChecked ? 'line-through' : ''
                            }`}
                          >
                            {item.label}
                          </span>
                        )}
                      </div>

                      {item.kind === 'personal' && !isEditing && (
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            type="button"
                            onClick={() => handleMovePersonalItem(item.id, -1)}
                            disabled={personalItems[0]?.id === item.id}
                            className="p-1 text-teal-storm hover:text-teal-deep disabled:opacity-30"
                            title="Move up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMovePersonalItem(item.id, 1)}
                            disabled={personalItems[personalItems.length - 1]?.id === item.id}
                            className="p-1 text-teal-storm hover:text-teal-deep disabled:opacity-30"
                            title="Move down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPersonalId(item.id);
                              setEditingPersonalText(item.label);
                            }}
                            className="p-1 text-teal-storm hover:text-teal-deep"
                            title="Edit item"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPersonalItems((prev) => prev.filter((p) => p.id !== item.id))
                            }
                            className="p-1 text-teal-storm hover:text-rose-600"
                            title="Remove item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Add custom personal item */}
            <div className="flex gap-2 pt-2 border-t border-teal-mist">
              <input
                type="text"
                value={newPersonalText}
                onChange={(e) => setNewPersonalText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddPersonalChecklist();
                  }
                }}
                placeholder="Add personal item (e.g. Inhaler, Keys)..."
                className="flex-1 px-3 py-2 rounded-xl border border-teal-blueGrey/60 bg-teal-cloudWhite text-xs text-teal-deep"
              />
              <button
                type="button"
                onClick={handleAddPersonalChecklist}
                className="px-3.5 py-2 rounded-xl bg-teal-deep text-white text-xs font-bold hover:bg-teal-ocean flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
