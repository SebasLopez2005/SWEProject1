// T118, T123, T128, T130 — account and sync (FR-201, FR-202, FR-205, FR-214, FR-217, FR-220).
import { useState } from 'react';
import { Alert, Switch, TextInput, View } from 'react-native';
import { formatShortDate } from '../../../domain/dates';
import { RepositoryError } from '../../../data/repository';
import type { Conflict } from '../../../sync/store';
import { useSync } from '../../../state/sync';
import { AppText, Banner, Button, Card, Screen, SectionHeader, Segmented, useTextScale } from '../../../ui/kit';
import { colors, MIN_TARGET, radius, space, typeScale } from '../../../ui/theme';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function Field(props: { value: string; onChangeText: (t: string) => void; placeholder: string; secure?: boolean; label: string; error?: string | null }) {
  const scale = useTextScale();
  return (
    <View style={{ gap: 4 }}>
      <TextInput
        value={props.value}
        onChangeText={props.onChangeText}
        placeholder={props.placeholder}
        placeholderTextColor={colors.faint}
        secureTextEntry={props.secure}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType={props.secure ? 'default' : 'email-address'}
        textContentType={props.secure ? 'password' : 'emailAddress'}
        keyboardAppearance="dark"
        accessibilityLabel={props.label}
        allowFontScaling={false}
        style={{
          minHeight: MIN_TARGET,
          borderRadius: radius.md,
          backgroundColor: colors.surfaceRaised,
          color: colors.text,
          paddingHorizontal: space.md,
          fontSize: typeScale.body.size * scale,
          borderWidth: 1,
          borderColor: props.error ? colors.danger : 'transparent',
        }}
      />
      {props.error ? (
        <AppText variant="secondary" color={colors.danger}>
          {props.error}
        </AppText>
      ) : null}
    </View>
  );
}

function when(ms: number | null) {
  if (!ms) return 'never';
  const d = new Date(ms);
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return `${formatShortDate(day)}, ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
}

function describeConflict(c: Conflict) {
  const what = c.aggregateType === 'workout' ? 'Workout' : c.aggregateType === 'routine' ? 'Routine' : 'Settings';
  const cloud = c.remoteDeleted
    ? 'Deleted in the cloud'
    : c.remotePayload && typeof c.remotePayload.name === 'string'
      ? `Cloud: "${c.remotePayload.name}"`
      : c.remotePayload && typeof c.remotePayload.workoutDate === 'string'
        ? `Cloud: workout on ${formatShortDate(c.remotePayload.workoutDate)}`
        : c.remotePayload
          ? 'Cloud has a different version'
          : 'Not in the cloud';
  return { what, cloud };
}

export default function Account() {
  const sync = useSync();
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [offline, setOffline] = useState(() => sync.dev?.offline() ?? false);

  const signedIn = sync.profile.ownerKind === 'account';
  const live = signedIn && sync.user?.userId === sync.profile.ownerId;

  const submit = async (forceMode?: 'signup' | 'signin') => {
    const useMode = forceMode ?? mode;
    const address = (email || (signedIn ? (sync.profile.email ?? '') : '')).trim();
    const e: typeof errors = {};
    if (!EMAIL.test(address)) e.email = 'Enter an email like name@example.com.';
    if (password.length < 8) e.password = 'Use at least 8 characters.';
    setErrors(e);
    if (e.email || e.password) return;
    setBusy(true);
    try {
      if (useMode === 'signup') {
        const r = await sync.signUp(address, password);
        setNotice(r === 'confirm_email' ? 'Check your email to confirm the account, then sign in.' : 'Account created. Everything on this phone is now yours and is uploading.');
      } else {
        await sync.signIn(address, password);
        setNotice('Signed in.');
      }
      setPassword('');
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'Could not sign in.' });
    }
    setBusy(false);
  };

  const signOut = async () => {
    try {
      await sync.signOut(false);
      setNotice('Signed out. This phone now has an empty device profile.');
    } catch (err) {
      if (err instanceof RepositoryError && err.code === 'NEEDS_CONFIRMATION') {
        Alert.alert('Changes not uploaded', `${err.message} Upload them first, or sign out and discard them.`, [
          { text: 'Upload first', style: 'cancel', onPress: () => void sync.syncNow() },
          {
            text: 'Discard and sign out',
            style: 'destructive',
            onPress: () => void sync.signOut(true).then(() => setNotice('Signed out. Unuploaded changes were discarded.')),
          },
        ]);
      } else setErrors({ form: err instanceof Error ? err.message : 'Could not sign out.' });
    }
  };

  const status = (() => {
    if (!signedIn) return null;
    if (sync.conflicts.length) return { text: `${sync.conflicts.length} need${sync.conflicts.length === 1 ? 's' : ''} attention`, color: colors.danger };
    if (sync.state.status === 'needs_sign_in' || !live) return { text: 'Needs sign-in — changes are kept on this phone', color: colors.accent };
    if (sync.syncing) return { text: 'Uploading…', color: colors.accent };
    if (sync.pending) {
      const why = sync.state.status === 'offline' ? ' (no connection)' : sync.state.status === 'error' ? ' (will retry)' : '';
      return { text: `${sync.pending} waiting to upload${why}`, color: colors.accent };
    }
    return { text: 'Everything is uploaded', color: colors.success };
  })();

  return (
    <Screen>
      {notice ? <Banner tone="success">{notice}</Banner> : null}
      {errors.form ? <Banner tone="danger">{errors.form}</Banner> : null}

      {!sync.gateway ? (
        <Card>
          <AppText weight="600">Cloud sync isn&apos;t set up in this build</AppText>
          <AppText variant="secondary" color={colors.muted}>
            Everything you log stays saved on this phone. A build with a Supabase project lets you create an account and upload it.
          </AppText>
        </Card>
      ) : signedIn ? (
        <>
          <SectionHeader title="Account" />
          <Card>
            <AppText weight="600">{sync.profile.email ?? 'Signed in'}</AppText>
            {status ? (
              <AppText color={status.color} accessibilityLabel={`Sync status: ${status.text}`}>
                {status.text}
              </AppText>
            ) : null}
            <AppText variant="secondary" color={colors.muted}>
              Last upload check: {when(sync.state.lastSyncedAt)} · {sync.gateway.label}
            </AppText>
            {sync.state.lastError && sync.state.status !== 'idle' ? (
              <AppText variant="secondary" color={colors.muted}>
                {sync.state.lastError}
              </AppText>
            ) : null}
            <Button title={sync.syncing ? 'Syncing…' : 'Sync now'} variant="secondary" disabled={sync.syncing || !live} onPress={() => void sync.syncNow()} />
          </Card>

          {!live ? (
            <>
              <SectionHeader title="Sign in again" />
              <Card>
                <Field value={email || (sync.profile.email ?? '')} onChangeText={setEmail} placeholder="Email" label="Email" error={errors.email} />
                <Field value={password} onChangeText={setPassword} placeholder="Password" secure label="Password" error={errors.password} />
                <Button
                  title={busy ? 'Signing in…' : 'Sign in'}
                  disabled={busy}
                  onPress={() => void submit('signin')}
                />
              </Card>
            </>
          ) : null}

          {sync.conflicts.length ? (
            <>
              <SectionHeader title="Needs attention" />
              {sync.conflicts.map((c) => {
                const d = describeConflict(c);
                const rejected = c.kind === 'rejected';
                return (
                  <Card key={`${c.aggregateType}:${c.aggregateId}`}>
                    <AppText weight="600">{d.what}</AppText>
                    <AppText variant="secondary" color={colors.muted}>
                      {c.reason}
                    </AppText>
                    {!rejected ? (
                      <AppText variant="secondary" color={colors.muted}>
                        {d.cloud}. This phone keeps its own version until you choose.
                      </AppText>
                    ) : null}
                    <View style={{ gap: space.sm }}>
                      {!rejected ? (
                        <Button
                          title={c.aggregateType === 'workout' ? "Keep this phone's as a copy" : "Keep this phone's"}
                          variant="secondary"
                          onPress={() => void sync.keepPhone(c.aggregateType, c.aggregateId)}
                        />
                      ) : null}
                      <Button
                        title={rejected ? 'Discard this change' : "Keep the cloud's"}
                        variant={rejected ? 'danger' : 'secondary'}
                        onPress={() => void sync.keepCloud(c.aggregateType, c.aggregateId)}
                      />
                    </View>
                  </Card>
                );
              })}
            </>
          ) : null}

          <Button title="Sign out" variant="danger" onPress={() => void signOut()} style={{ marginTop: space.md }} />
        </>
      ) : (
        <>
          <SectionHeader title="Back up and sync" />
          <Card>
            <Segmented
              accessibilityLabel="Create an account or sign in"
              options={[
                { value: 'signup', label: 'Create account' },
                { value: 'signin', label: 'Sign in' },
              ]}
              value={mode}
              onChange={(m) => {
                setMode(m);
                setErrors({});
              }}
            />
            <AppText variant="secondary" color={colors.muted}>
              Everything already on this phone moves into the account and uploads. The first sign-in needs a connection; after that,
              logging works offline as before.
            </AppText>
            <Field value={email} onChangeText={(t) => { setEmail(t); setErrors((e) => ({ ...e, email: undefined })); }} placeholder="Email" label="Email" error={errors.email} />
            <Field value={password} onChangeText={(t) => { setPassword(t); setErrors((e) => ({ ...e, password: undefined })); }} placeholder="Password (8+ characters)" secure label="Password" error={errors.password} />
            <Button title={busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'} disabled={busy} onPress={() => void submit()} />
          </Card>
        </>
      )}

      {__DEV__ ? (
        <>
          <SectionHeader title="Developer" />
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: MIN_TARGET }}>
              <AppText style={{ flex: 1 }}>Use in-memory test server</AppText>
              <Switch
                value={sync.testServer}
                onValueChange={sync.setTestServer}
                trackColor={{ true: colors.accent, false: colors.surfacePressed }}
                accessibilityLabel="Use the in-memory test server"
              />
            </View>
            <AppText variant="secondary" color={colors.muted}>
              Development builds only. Behaves like the cloud and is lost when the app reloads.
            </AppText>
            {sync.dev ? (
              <View style={{ gap: space.sm }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: MIN_TARGET }}>
                  <AppText style={{ flex: 1 }}>Simulate no connection</AppText>
                  <Switch
                    value={offline}
                    onValueChange={(on) => {
                      sync.dev?.setOffline(on);
                      setOffline(on);
                      if (!on) void sync.syncNow();
                    }}
                    trackColor={{ true: colors.accent, false: colors.surfacePressed }}
                    accessibilityLabel="Simulate no connection to the test server"
                  />
                </View>
                <Button title="Change on another phone" variant="secondary" onPress={() => void sync.dev?.changeOnAnotherPhone().then(setNotice)} />
                <Button
                  title="Expire session"
                  variant="secondary"
                  onPress={() => {
                    sync.dev?.expireSession();
                    setNotice('Session expired on the test server.');
                  }}
                />
              </View>
            ) : null}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
