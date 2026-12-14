import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { StudyWorkspace } from './components/ModuleStudy/StudyWorkspace';
import { ExamEngine } from './components/ModuleExam/ExamEngine';
import { MultiplayerLobby } from './components/ModuleMultiplayer/MultiplayerLobby';
import { ReviewCenter } from './components/ModuleReview/ReviewCenter';
import { SubjectId } from './types';
import { getInitialStudyData, saveStudyData, UserStudyData, getActiveSubject, saveActiveSubject } from './utils/storage';
import { AppSettings, getAppSettings, saveAppSettings } from './utils/settingsStorage';
import {
  ExamPhase,
  PAGE_LABELS,
  ShortcutConfig,
  loadShortcutConfig,
  resolveActionForEvent,
  saveShortcutConfig,
} from './utils/shortcutManager';

// Helper to extract tab, subject and room code from URL parameters or hash
function parseUrlNavigation(): {
  tab: 'study' | 'exam' | 'multiplayer' | 'review';
  roomCode: string | null;
  subject: SubjectId;
} {
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const hash = window.location.hash || '';

    let sub: SubjectId = getActiveSubject();
    const urlSub = (searchParams.get('subject') || searchParams.get('course') || '').toLowerCase();
    if (urlSub === 'gdtmqt') sub = 'gdtmqt';
    else if (urlSub === 'tma301' || urlSub === 'tma' || urlSub === 'itl') sub = 'tma301';
    else if (urlSub === 'imk') sub = 'imk';
    else if (urlSub === 'shtt') sub = 'shtt';

    // Check room code in query params (?room=... or ?r=... or ?join=...)
    let room = searchParams.get('room') || searchParams.get('r') || searchParams.get('join');

    // Also check hash for room if query param not present (#room=... or #/room/...)
    if (!room && hash) {
      const cleanHash = hash.replace(/^#\/?/, '');
      const hashParams = new URLSearchParams(cleanHash.includes('?') ? cleanHash.split('?')[1] : cleanHash);
      room = hashParams.get('room') || hashParams.get('r');
      if (!room) {
        const match = cleanHash.match(/(?:room\/|^room=)([a-zA-Z0-9_-]+)/i);
        if (match) room = match[1];
      }
    }

    const tabParam = searchParams.get('tab');
    // If a room parameter is present, prioritize the multiplayer room tab
    if (room) {
      return { tab: 'multiplayer', roomCode: room.trim().toUpperCase(), subject: sub };
    }
    if (tabParam === 'study' || tabParam === 'exam' || tabParam === 'multiplayer' || tabParam === 'review') {
      return { tab: tabParam, roomCode: null, subject: sub };
    }
    if (hash.includes('multiplayer')) {
      return { tab: 'multiplayer', roomCode: null, subject: sub };
    }
    return { tab: 'study', roomCode: null, subject: sub };
  } catch (err) {
    console.error('Error parsing URL navigation:', err);
  }
  return { tab: 'study', roomCode: null, subject: 'shtt' };
}

export default function App() {
  const [initialNav] = useState(parseUrlNavigation);
  const [activeSubject, setActiveSubject] = useState<SubjectId>(initialNav.subject);
  const [activeTab, setActiveTab] = useState<'study' | 'exam' | 'multiplayer' | 'review'>(initialNav.tab);
  const [initialRoomCode, setInitialRoomCode] = useState<string | null>(initialNav.roomCode);
  const [reviewSubTab, setReviewSubTab] = useState<'duration' | 'cases' | 'flashcards' | 'studybook' | 'progress'>('cases');
  const [studyData, setStudyData] = useState<UserStudyData>(() => getInitialStudyData(initialNav.subject));
  const [settings, setSettings] = useState<AppSettings>(getAppSettings);
  const [shortcutConfig, setShortcutConfig] = useState<ShortcutConfig>(() => loadShortcutConfig());

  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [examStatus, setExamStatus] = useState<ExamPhase>('config');

  const isAnyModalOpen = showShortcutsModal || showSettingsModal || showProfileModal;

  const handleUpdateSettings = (newSettings: AppSettings) => {
    setSettings(newSettings);
    saveAppSettings(newSettings);
  };

  const handleUpdateShortcutConfig = useCallback((nextConfig: ShortcutConfig) => {
    setShortcutConfig(nextConfig);
    saveShortcutConfig(nextConfig);
  }, []);

  useEffect(() => {
    saveStudyData(studyData, activeSubject);
  }, [studyData, activeSubject]);

  useEffect(() => {
    document.title = `${PAGE_LABELS[activeTab]} - tôi là con bò, sáng phải rống; bạn là sv ftu, sống phải ráng`;
  }, [activeTab]);

  // Sync navigation on browser back/forward or URL state changes
  useEffect(() => {
    const handlePopState = () => {
      const nav = parseUrlNavigation();
      setActiveTab(nav.tab);
      if (nav.roomCode) {
        setInitialRoomCode(nav.roomCode);
      }
      if (nav.subject !== activeSubject) {
        setActiveSubject(nav.subject);
        setStudyData(getInitialStudyData(nav.subject));
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [activeSubject]);

  const handleSubjectChange = (newSubject: SubjectId) => {
    if (newSubject === activeSubject) return;
    // Save current data first
    saveStudyData(studyData, activeSubject);
    saveActiveSubject(newSubject);
    setActiveSubject(newSubject);
    // Load new subject's isolated data
    const newData = getInitialStudyData(newSubject);
    setStudyData(newData);

    try {
      const url = new URL(window.location.href);
      url.searchParams.set('subject', newSubject);
      window.history.replaceState(null, '', url.pathname + url.search);
    } catch (e) {
      console.error(e);
    }
  };

  const handleTabChange = useCallback(
    (tab: 'study' | 'exam' | 'multiplayer' | 'review') => {
      setActiveTab(tab);
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('tab', tab);
        url.searchParams.set('subject', activeSubject);
        if (tab !== 'multiplayer') {
          url.searchParams.delete('room');
          url.searchParams.delete('r');
          url.searchParams.delete('join');
        }
        window.history.replaceState(null, '', url.pathname + url.search);
      } catch (e) {
        console.error(e);
      }
    },
    [activeSubject]
  );

  // Centralized global system & tab navigation shortcuts
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const action = resolveActionForEvent(e, shortcutConfig, {
        page: activeTab,
        examStatus: activeTab === 'exam' ? examStatus : undefined,
        url: window.location.href,
        isModalOpen: isAnyModalOpen,
      });
      if (!action) return;

      switch (action) {
        case 'toggle_shortcuts':
          e.preventDefault();
          setShowShortcutsModal((prev) => !prev);
          break;
        case 'open_settings':
          e.preventDefault();
          setShowSettingsModal((prev) => !prev);
          break;
        case 'switch_tab_study':
          e.preventDefault();
          handleTabChange('study');
          break;
        case 'switch_tab_exam':
          e.preventDefault();
          handleTabChange('exam');
          break;
        case 'switch_tab_multiplayer':
          e.preventDefault();
          handleTabChange('multiplayer');
          break;
        case 'switch_tab_review':
          e.preventDefault();
          handleTabChange('review');
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [shortcutConfig, activeTab, examStatus, isAnyModalOpen, handleTabChange]);

  const handleUpdateProfile = (name: string, avatar: string) => {
    setStudyData((prev) => ({
      ...prev,
      userProfile: { name, avatar },
    }));
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex flex-col font-body selection:bg-[var(--accent-primary)] selection:text-white">
      <Header
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        reviewSubTab={reviewSubTab}
        setReviewSubTab={setReviewSubTab}
        studyData={studyData}
        onUpdateProfile={handleUpdateProfile}
        activeSubject={activeSubject}
        onSelectSubject={handleSubjectChange}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        shortcutConfig={shortcutConfig}
        onUpdateShortcutConfig={handleUpdateShortcutConfig}
        examStatus={examStatus}
        showShortcutsModal={showShortcutsModal}
        setShowShortcutsModal={setShowShortcutsModal}
        showSettingsModal={showSettingsModal}
        setShowSettingsModal={setShowSettingsModal}
        showProfileModal={showProfileModal}
        setShowProfileModal={setShowProfileModal}
      />

      <main className="flex-1">
        {activeTab === 'study' && (
          <StudyWorkspace
            studyData={studyData}
            onUpdateStudyData={setStudyData}
            activeSubject={activeSubject}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            shortcutConfig={shortcutConfig}
            isModalOpen={isAnyModalOpen}
            onOpenStudyBook={() => {
              setReviewSubTab('studybook');
              handleTabChange('review');
            }}
          />
        )}

        {activeTab === 'exam' && (
          <ExamEngine
            studyData={studyData}
            onUpdateStudyData={setStudyData}
            activeSubject={activeSubject}
            shortcutConfig={shortcutConfig}
            isModalOpen={isAnyModalOpen}
            onExamStatusChange={setExamStatus}
          />
        )}

        {activeTab === 'multiplayer' && (
          <MultiplayerLobby
            studyData={studyData}
            onUpdateStudyData={setStudyData}
            initialRoomCode={initialRoomCode}
            onClearRoomCode={() => setInitialRoomCode(null)}
            activeSubject={activeSubject}
          />
        )}

        {activeTab === 'review' && (
          <ReviewCenter
            studyData={studyData}
            onUpdateStudyData={setStudyData}
            subTab={reviewSubTab}
            setSubTab={setReviewSubTab}
            activeSubject={activeSubject}
            isModalOpen={isAnyModalOpen}
          />
        )}
      </main>
    </div>
  );
}
