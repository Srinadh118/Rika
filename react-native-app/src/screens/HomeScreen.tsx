import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View, useColorScheme, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../auth/AuthContext';
import { appApi, type Day, type DaySlot, type TrackerField } from '../auth/api';

type HomeTab = 'today' | 'stats' | 'log';
const homeTabs: { id: HomeTab; label: string; heading: string }[] = [
  { id: 'today', label: 'Today', heading: 'DAY.' },
  { id: 'stats', label: 'Stats', heading: 'STATS.' },
  { id: 'log', label: 'Log', heading: 'LOG.' },
];

export function HomeScreen() {
  const { logout } = useAuth();
  const systemDark = useColorScheme() === 'dark';
  const { width } = useWindowDimensions();
  const [darkModeOverride, setDarkModeOverride] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState<HomeTab>('today');
  const [isProfile, setIsProfile] = useState(false);
  const [day, setDay] = useState<Day | null>(null);
  const [dayLoading, setDayLoading] = useState(true);
  const [dayError, setDayError] = useState('');
  const [selectedTracker, setSelectedTracker] = useState<string | null>(null);
  const [draftValues, setDraftValues] = useState<Record<string, unknown>>({});
  const [savingTracker, setSavingTracker] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;
  const isDark = darkModeOverride ?? systemDark;
  const theme = isDark ? darkStyles : lightStyles;
  const panResponder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) > 30 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.25,
    onPanResponderRelease: (_, gesture) => {
      if (Math.abs(gesture.dx) < 60) return;
      const index = homeTabs.findIndex((tab) => tab.id === activeTabRef.current);
      const nextIndex = Math.max(0, Math.min(homeTabs.length - 1, index + (gesture.dx < 0 ? 1 : -1)));
      activeTabRef.current = homeTabs[nextIndex].id;
      setActiveTab(homeTabs[nextIndex].id);
      setIsProfile(false);
    },
  }), []);

  function selectTab(tab: HomeTab) {
    activeTabRef.current = tab;
    setActiveTab(tab);
    setIsProfile(false);
  }

  useEffect(() => {
    let active = true;
    appApi.day().then((today) => {
      if (active) setDay(today);
    }).catch((cause) => {
      if (active) setDayError(cause instanceof Error ? cause.message : 'Could not load today.');
    }).finally(() => {
      if (active) setDayLoading(false);
    });
    const clock = setInterval(() => setNow(new Date()), 30_000);
    return () => {
      active = false;
      clearInterval(clock);
    };
  }, []);

  const slots = day?.slots ?? [];
  const completed = slots.filter((slot) => slot.state === 'resolved' && slot.resolution !== 'skipped').length;
  const taskSlots = slots.filter((slot) => slot.category === 'task');
  const valueSlots = slots.filter((slot) => slot.category !== 'task');
  const total = slots.length;
  const percentage = total ? Math.round((completed / total) * 100) : 0;
  const inProgress = slots.filter((slot) => slot.state === 'acknowledged');

  const dateLabel = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: '2-digit', year: 'numeric' }).toUpperCase();
  const timeLabel = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });

  function valuesFor(slot: DaySlot): Record<string, unknown> {
    const last = slot.entries[slot.entries.length - 1]?.value;
    if (last && typeof last === 'object' && !Array.isArray(last)) return last as Record<string, unknown>;
    return slot.fields?.[0] && last !== undefined ? { [slot.fields[0].key]: last } : {};
  }

  async function toggleTaskField(slot: DaySlot, key: string, checked: boolean) {
    if (!day) return;
    setSavingTracker(true);
    try { setDay(await appApi.log(day.date, slot.trackerId, { ...valuesFor(slot), [key]: checked })); }
    catch (cause) { setDayError(cause instanceof Error ? cause.message : 'Could not update this task.'); }
    finally { setSavingTracker(false); }
  }

  async function saveTracker(slot: DaySlot) {
    if (!day) return;
    const fields = slot.fields?.length ? slot.fields : [{ key: 'value', label: slot.name, type: slot.type || 'note', required: true }];
    const currentValues = valuesFor(slot);
    const values = Object.fromEntries(fields.map((field) => [field.key, draftValues[field.key] ?? currentValues[field.key]]));
    setSavingTracker(true);
    try {
      setDay(await appApi.log(day.date, slot.trackerId, fields.length === 1 && fields[0].key === 'value' ? values.value : values));
      setSelectedTracker(null);
      setDraftValues({});
    } catch (cause) { setDayError(cause instanceof Error ? cause.message : 'Could not save this tracker.'); }
    finally { setSavingTracker(false); }
  }

  return (
    <>
    <View style={[styles.screen, theme.screen]}>
      <View style={[styles.header, theme.header]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go to home" onPress={() => selectTab('today')} style={styles.wordmarkButton}>
          <Text style={[styles.wordmark, theme.foreground]}>R<Text style={styles.wordmarkPeriod}>.</Text></Text>
        </Pressable>
        <Text style={[styles.navTitle, theme.foreground]}>Day.</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isProfile ? 'Return to day' : 'Open profile'}
          onPress={() => setIsProfile((current) => !current)}
          style={({ pressed }) => [styles.profileButton, theme.profileButton, isProfile && theme.profileActive, pressed && theme.pressed]}
        >
          <Text style={[styles.profileGlyph, theme.profileGlyph, isProfile && theme.profileGlyphActive]}>P</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.content} {...panResponder.panHandlers}>
        {!isProfile ? activeTab === 'today' ? (
          <View>
            <View style={[styles.todayDate, theme.todayDate]}>
              <Text style={[styles.todayDateText, theme.muted]}>{dateLabel} · {timeLabel}</Text>
            </View>
            <View style={[styles.todaySummary, width < 440 && styles.todaySummaryNarrow]}>
              <View style={styles.todayProgress}>

                <Text style={[styles.todayPercentage, theme.foreground, { fontSize: Math.min(144, (width - 48) * 0.45), lineHeight: Math.min(132, (width - 48) * 0.42) }]}>{dayLoading ? '—' : percentage}<Text style={[styles.percentSign, { fontSize: Math.min(48, (width - 48) * 0.15) }]}>%</Text></Text>
              </View>
              <View style={[styles.todayStatus, width < 440 && styles.todayStatusNarrow]}>
                <Text style={styles.inProgressText}>{inProgress.length ? 'IN PROGRESS.' : total && completed === total ? 'COMPLETE.' : 'READY.'}</Text>
                <Text style={[styles.countText, theme.foreground]}>{completed} OF {total}</Text>
              </View>
            </View>
            <View style={[styles.routinesSection, theme.routineSection]}>
              {dayLoading ? <Text style={[styles.emptyText, theme.foreground]}>Loading today…</Text> : dayError ? <Text style={styles.errorText}>{dayError}</Text> : valueSlots.length ? (
                <View style={styles.trackerGrid}>
                  {valueSlots.map((slot) => {
                    const expanded = selectedTracker === slot.trackerId;
                    const saved = slot.entries.length > 0;
                    const values = valuesFor(slot);
                    const fields = slot.fields?.length ? slot.fields : [{ key: 'value', label: slot.name, type: slot.type || 'note', required: true }];
                    return <View key={slot.trackerId} style={[styles.trackerTile, theme.trackerTile, expanded && styles.trackerTileExpanded]}>
                      <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => { setSelectedTracker(expanded ? null : slot.trackerId); setDraftValues({}); }} style={[styles.trackerTileToggle, expanded && styles.trackerTileToggleExpanded]}>
                        <Text style={[styles.trackerTileName, theme.foreground, saved && theme.savedName, expanded && styles.trackerTileNameExpanded]}>{slot.name}</Text>
                        {saved && <View style={styles.trackerTileValues}>{fields.map((field) => values[field.key] === undefined ? null : <Text key={field.key} style={styles.trackerTileValue}>{field.type === 'toggle' ? (values[field.key] ? 'YES' : 'NO') : String(values[field.key])}</Text>)}</View>}
                      </Pressable>
                      {expanded && <View style={styles.trackerFields}>{fields.map((field: TrackerField) => {
                        const value = draftValues[field.key] ?? values[field.key] ?? '';
                        return <View key={field.key} style={styles.trackerFieldRow}>{field.type !== 'time' && <Text style={[styles.trackerFieldLabel, theme.mutedText]}>{field.label}{field.required ? ' *' : ''}</Text>}{field.type === 'toggle' ? <Switch value={value === true} onValueChange={(checked) => setDraftValues((current) => ({ ...current, [field.key]: checked }))} trackColor={{ false: '#737373', true: '#0000FF' }} /> : <TextInput accessibilityLabel={field.label} value={String(value)} onChangeText={(text) => setDraftValues((current) => ({ ...current, [field.key]: field.type === 'numeric' && text ? Number(text) : text }))} keyboardType={field.type === 'time' ? 'numbers-and-punctuation' : field.type === 'numeric' ? 'decimal-pad' : 'default'} placeholder={field.type === 'time' ? 'HH:mm' : field.type === 'numeric' ? '0' : 'Add a note'} placeholderTextColor={isDark ? '#A1A1AA' : '#737373'} style={[styles.trackerInput, theme.trackerInput]} />}</View>;
                      })}<Pressable disabled={savingTracker} onPress={() => void saveTracker(slot)} style={[styles.trackerSave, theme.trackerSave]}><Text style={[styles.trackerSaveText, theme.trackerSaveText]}>{savingTracker ? 'SAVING…' : 'SAVE ENTRY'}</Text></Pressable></View>}
                    </View>;
                  })}
                </View>
              ) : taskSlots.length === 0 ? <Text style={[styles.emptyText, theme.foreground]}>No trackers scheduled today.</Text> : null}
            </View>
            {!dayLoading && !dayError && taskSlots.map((slot) => {
              const fields = slot.fields || [];
              const values = valuesFor(slot);
              const completedTasks = fields.filter((field) => values[field.key] === true).length;
              return <View key={slot.trackerId} style={[styles.taskCard, theme.taskCard]}>
                <View style={[styles.taskHeader, theme.taskHeader]}>
                  <View style={[styles.taskMark, theme.taskMark]}><Text style={[styles.taskMarkText, theme.foreground]}>□</Text></View>
                  <View style={styles.taskHeading}><Text style={[styles.taskTitle, theme.foreground]}>{slot.name.toUpperCase()}</Text><Text style={[styles.taskSubtitle, theme.mutedText]}>{completedTasks} / {fields.length} DONE</Text></View>
                  <Text style={[styles.taskCount, theme.foreground]}>{completedTasks}/{fields.length}</Text>
                </View>
                <View style={[styles.taskProgressTrack, theme.taskProgressTrack]}><View style={[styles.taskProgressFill, { width: `${fields.length ? (completedTasks / fields.length) * 100 : 0}%` }]} /></View>
                {fields.map((field) => {
                  const checked = values[field.key] === true;
                  return <Pressable key={field.key} accessibilityRole="checkbox" accessibilityState={{ checked }} disabled={savingTracker || field.type !== 'toggle'} onPress={() => void toggleTaskField(slot, field.key, !checked)} style={[styles.taskRow, theme.taskRow]}>
                    <View style={[styles.taskCheckbox, theme.taskCheckbox, checked && styles.taskCheckboxChecked]}><Text style={styles.taskCheckmark}>{checked ? '✓' : ''}</Text></View>
                    <Text style={[styles.taskLabel, theme.foreground, checked && theme.completedTaskLabel]}>{field.label}</Text>
                    <Text style={[styles.taskAction, theme.foreground]}>↗</Text>
                  </Pressable>;
                })}
              </View>;
            })}
          </View>
        ) : (
          <>
            <Text style={[styles.caption, theme.muted]}>{activeTab.toUpperCase()}</Text>
            <Text style={[styles.title, theme.foreground]}>{homeTabs.find((tab) => tab.id === activeTab)?.heading}</Text>
          </>
        ) : (
          <>
            <View style={styles.profileSection}>
              <Text style={[styles.caption, theme.muted]}>ACCOUNT</Text>
              <Text style={[styles.title, theme.foreground]}>PROFILE.</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => void logout()}
                style={({ pressed }) => [styles.logout, theme.logout, pressed && theme.pressed]}
              >
                <Text style={[styles.logoutText, theme.logoutText]}>LOG OUT</Text>
              </Pressable>
            </View>
            <View style={[styles.profileSection, styles.settingsSection, theme.sectionRule]}>
              <Text style={[styles.caption, theme.muted]}>SETTINGS</Text>
              <View style={styles.settingsRow}>
                <View style={styles.settingsCopy}>
                  <Text style={[styles.settingTitle, theme.foreground]}>Dark mode</Text>
                  <Text style={[styles.settingDescription, theme.mutedText]}>Use a dark background throughout the app.</Text>
                </View>
                <Switch
                  value={isDark}
                  onValueChange={setDarkModeOverride}
                  accessibilityLabel="Dark mode"
                  trackColor={{ false: '#E5E5E5', true: '#01010D' }}
                  thumbColor={isDark ? '#FFFFFF' : '#000000'}
                  ios_backgroundColor="#E5E5E5"
                />
              </View>
            </View>
          </>
        )}
      </ScrollView>
      <View style={[styles.bottomTabs, theme.bottomTabs]} accessibilityRole="tablist">
        {homeTabs.map((tab, index) => {
          const selected = !isProfile && activeTab === tab.id;
          return (
            <Pressable
              key={tab.id}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => selectTab(tab.id)}
              style={({ pressed }) => [styles.bottomTab, index === homeTabs.length - 1 && styles.bottomTabLast, index < homeTabs.length - 1 && theme.tabDivider, selected && theme.tabActive, pressed && theme.pressed]}
            >
              <Text style={[styles.bottomTabText, theme.tabText, selected && theme.tabActiveText]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
    <StatusBar style={isDark ? 'light' : 'dark'} />
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    borderBottomWidth: 4,
  },
  wordmarkButton: { width: 48, minHeight: 48, justifyContent: 'center' },
  wordmark: { fontSize: 28, fontWeight: '900', letterSpacing: -1 },
  wordmarkPeriod: { color: '#0000FF' },
  navTitle: { flex: 1, fontSize: 18, fontWeight: '700', textAlign: 'center' },
  profileButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
  },
  profileGlyph: { fontSize: 20, fontWeight: '900' },
  content: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 32, paddingBottom: 32 },
  profileSection: { paddingBottom: 32 },
  settingsSection: { paddingTop: 28, borderTopWidth: 4 },
  caption: {
    marginBottom: 18,
    paddingLeft: 12,
    borderLeftWidth: 3,
    fontFamily: 'monospace',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  title: { fontSize: 72, fontWeight: '900', letterSpacing: -3, lineHeight: 78 },
  logout: {
    minHeight: 56,
    justifyContent: 'center',
    alignItems: 'flex-start',
    marginTop: 32,
    paddingHorizontal: 16,
    borderWidth: 3,
  },
  logoutText: { fontFamily: 'monospace', fontSize: 13, fontWeight: '700', letterSpacing: 1.2 },
  settingsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  settingsCopy: { flex: 1, gap: 6 },
  settingTitle: { fontSize: 20, fontWeight: '700' },
  settingDescription: { fontSize: 14, fontWeight: '700', lineHeight: 20 },
  todayDate: { paddingLeft: 12, borderLeftWidth: 3 },
  todayDateText: { fontFamily: 'monospace', fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  todaySummary: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, marginTop: 40 },
  todaySummaryNarrow: { flexDirection: 'column', alignItems: 'flex-start', gap: 24 },
  todayStatusNarrow: { alignItems: 'flex-start' },
  todayProgress: { flexShrink: 1 },

  todayPercentage: { fontSize: 144, fontWeight: '900', letterSpacing: -7, lineHeight: 132 },
  percentSign: { fontSize: 48, letterSpacing: -2 },
  todayStatus: { alignItems: 'flex-end', paddingBottom: 4 },
  inProgressText: { color: '#0000FF', fontSize: 28, fontWeight: '900', letterSpacing: -1.3 },
  countText: { marginTop: 8, fontSize: 22, fontWeight: '900' },
  routinesSection: { marginTop: 36, paddingTop: 24, borderTopWidth: 4 },
  trackerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  trackerTile: { width: '48%', aspectRatio: 1.7, borderWidth: 3 },
  trackerTileExpanded: { width: '100%', aspectRatio: undefined },
  trackerTileToggle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 8 },
  trackerTileToggleExpanded: { flex: 0, minHeight: 0, alignItems: 'flex-start', justifyContent: 'flex-start', padding: 10, paddingBottom: 4 },
  trackerTileName: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  trackerTileNameExpanded: { textAlign: 'left' },
  trackerTileValues: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  trackerTileValue: { color: '#0000FF', fontFamily: 'monospace', fontSize: 12, fontWeight: '700' },
  trackerFields: { minWidth: 0, gap: 8, paddingHorizontal: 10, paddingBottom: 10 },
  trackerFieldRow: { minWidth: 0, gap: 4 },
  trackerFieldLabel: { fontFamily: 'monospace', fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  trackerInput: { width: '100%', height: 38, borderWidth: 3, paddingHorizontal: 8, fontSize: 15, fontWeight: '700' },
  trackerSave: { width: '100%', minHeight: 38, alignItems: 'center', justifyContent: 'center', borderWidth: 3 },
  trackerSaveText: { fontFamily: 'monospace', fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  taskCard: { marginTop: 18, borderWidth: 3 },
  taskHeader: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderBottomWidth: 1 },
  taskMark: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderWidth: 3 },
  taskMarkText: { fontSize: 17, fontWeight: '700' },
  taskHeading: { flex: 1, gap: 3 },
  taskTitle: { fontSize: 14, fontWeight: '900' },
  taskSubtitle: { fontFamily: 'monospace', fontSize: 9, fontWeight: '700', letterSpacing: 0.8 },
  taskCount: { paddingHorizontal: 6, paddingVertical: 4, borderWidth: 1, fontFamily: 'monospace', fontSize: 9, fontWeight: '700' },
  taskProgressTrack: { height: 8, marginHorizontal: 8, borderWidth: 1 },
  taskProgressFill: { height: '100%', backgroundColor: '#0000FF' },
  taskRow: { minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, paddingVertical: 5, borderTopWidth: 1 },
  taskCheckbox: { width: 14, height: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  taskCheckboxChecked: { borderColor: '#0000FF', backgroundColor: '#0000FF' },
  taskCheckmark: { color: '#FFFFFF', fontSize: 10, fontWeight: '900', lineHeight: 12 },
  taskLabel: { flex: 1, fontSize: 11, fontWeight: '700' },
  taskAction: { width: 17, height: 17, borderWidth: 1, textAlign: 'center', fontSize: 11 },
  emptyText: { marginTop: 16, fontSize: 14, fontWeight: '700' },
  errorText: { marginTop: 16, color: '#FF0000', fontSize: 14, fontWeight: '700' },
  bottomTabs: {
    height: 60,
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 0,
    borderTopWidth: 4,
  },
  bottomTab: { flex: 1, height: 60, alignItems: 'center', justifyContent: 'center', borderRightWidth: 3 },
  bottomTabLast: { borderRightWidth: 0 },
  bottomTabText: { fontSize: 14, fontWeight: '700' },
});

const lightStyles = StyleSheet.create({
  screen: { backgroundColor: '#FFFFFF' },
  todayDate: { borderLeftColor: '#000000' },
  routineSection: { borderTopColor: '#000000' },
  taskCard: { borderColor: '#000000' },
  taskHeader: { borderBottomColor: '#000000' },
  taskMark: { borderColor: '#000000' },
  taskProgressTrack: { borderColor: '#000000', backgroundColor: '#E5E5E5' },
  taskRow: { borderTopColor: '#000000' },
  taskCheckbox: { borderColor: '#000000' },
  completedTaskLabel: { color: '#737373', textDecorationLine: 'line-through' },
  trackerTile: { borderColor: '#000000' },
  savedName: { color: '#737373' },
  trackerInput: { color: '#000000', borderColor: '#000000', backgroundColor: '#FFFFFF' },
  trackerSave: { borderColor: '#000000', backgroundColor: '#01010D' },
  trackerSaveText: { color: '#FFFFFF' },
  header: { backgroundColor: '#FFFFFF', borderBottomColor: '#000000' },
  bottomTabs: { backgroundColor: '#FFFFFF', borderTopColor: '#000000' },
  tabDivider: { borderRightColor: '#000000' },
  tabText: { color: '#000000' },
  tabActive: { backgroundColor: '#01010D' },
  tabActiveText: { color: '#FFFFFF' },
  foreground: { color: '#000000' },
  muted: { color: '#737373', borderLeftColor: '#000000' },
  mutedText: { color: '#737373' },
  sectionRule: { borderTopColor: '#000000' },
  profileButton: { borderColor: '#000000', backgroundColor: '#FFFFFF' },
  profileActive: { backgroundColor: '#01010D' },
  profileGlyph: { color: '#000000' },
  profileGlyphActive: { color: '#FFFFFF' },
  logout: { borderColor: '#000000', backgroundColor: '#01010D' },
  logoutText: { color: '#FFFFFF' },
  pressed: { backgroundColor: '#F4F4F5' },
});

const darkStyles = StyleSheet.create({
  screen: { backgroundColor: '#01010D' },
  todayDate: { borderLeftColor: '#FFFFFF' },
  routineSection: { borderTopColor: '#FFFFFF' },
  taskCard: { borderColor: '#FFFFFF' },
  taskHeader: { borderBottomColor: '#FFFFFF' },
  taskMark: { borderColor: '#FFFFFF' },
  taskProgressTrack: { borderColor: '#FFFFFF', backgroundColor: '#37373F' },
  taskRow: { borderTopColor: '#FFFFFF' },
  taskCheckbox: { borderColor: '#FFFFFF' },
  completedTaskLabel: { color: '#A1A1AA', textDecorationLine: 'line-through' },
  trackerTile: { borderColor: '#FFFFFF' },
  savedName: { color: '#A1A1AA' },
  trackerInput: { color: '#FFFFFF', borderColor: '#FFFFFF', backgroundColor: '#01010D' },
  trackerSave: { borderColor: '#FFFFFF', backgroundColor: '#FFFFFF' },
  trackerSaveText: { color: '#000000' },
  header: { backgroundColor: '#01010D', borderBottomColor: '#FFFFFF' },
  bottomTabs: { backgroundColor: '#01010D', borderTopColor: '#FFFFFF' },
  tabDivider: { borderRightColor: '#FFFFFF' },
  tabText: { color: '#FFFFFF' },
  tabActive: { backgroundColor: '#FFFFFF' },
  tabActiveText: { color: '#000000' },
  foreground: { color: '#FFFFFF' },
  muted: { color: '#A1A1AA', borderLeftColor: '#FFFFFF' },
  mutedText: { color: '#A1A1AA' },
  sectionRule: { borderTopColor: '#FFFFFF' },
  profileButton: { borderColor: '#FFFFFF', backgroundColor: '#01010D' },
  profileActive: { backgroundColor: '#FFFFFF' },
  profileGlyph: { color: '#FFFFFF' },
  profileGlyphActive: { color: '#000000' },
  logout: { borderColor: '#FFFFFF', backgroundColor: '#FFFFFF' },
  logoutText: { color: '#000000' },
  pressed: { backgroundColor: '#22222A' },
});
