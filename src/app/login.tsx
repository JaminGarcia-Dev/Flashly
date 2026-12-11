import { router, useLocalSearchParams } from 'expo-router';
import { Check, Compass, Eye, EyeOff, Play } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAndroidKeyboardPadding } from '@/components/use-keyboard-height';

import { appInfo } from '@/application/app-info';
import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { useLang } from '@/application/use-lang';
import { useResponsive } from '@/application/use-responsive';
import { useErrorText } from '@/components/localize-error';
import { CareerPicker } from '@/components/career-picker';
import { PwaInstallBanner } from '@/components/pwa-install-banner';
import { SecurityTrustCard } from '@/components/security-trust-card';
import { Button, Card, ChoiceChip, Field, FlashlyLogo, SegmentedControl, Txt } from '@/components/ui';
import { radius, space, usePalette } from '@/constants/theme';
import type { UtsvCareer } from '@/domain/academic-support';
import { completeEmail, isTeacherEmail, PROFILE_LIMITS, SEMESTER_VALUES } from '@/domain/student';

type Mode = 'signin' | 'signup';

/** Con escribir la matrícula aparece el dominio institucional para completarlo con un toque. */
const EmailSuggestions = ({ email, onPick }: { email: string; onPick: (email: string) => void }) => {
  const c = usePalette();
  const suggestions = completeEmail(email);
  if (suggestions.length === 0) return null;
  return (
    <Animated.View entering={FadeIn.duration(160)} style={{ gap: 6 }}>
      <Txt variant="caption" color={c.tint} style={{ fontWeight: '700' }}>
        Toca tu dominio para completar el correo:
      </Txt>
      <View style={styles.suggestions}>
        {suggestions.map((suggestion) => (
          <ChoiceChip key={suggestion} label={`Usar @${suggestion.split('@')[1]}`} selected={false} onPress={() => onPick(suggestion)} />
        ))}
      </View>
    </Animated.View>
  );
};

export default function Login() {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const { demo } = useLocalSearchParams<{ demo?: string }>();
  const { t } = useLang();
  const errorText = useErrorText();
  const signIn = useSession((s) => s.signIn);
  const signUp = useSession((s) => s.signUp);
  const sendPasswordReset = useSession((s) => s.sendPasswordReset);
  const enterDemoMode = useSession((s) => s.enterDemoMode);
  const privacyAccepted = useSession((s) => s.privacyAccepted);
  const acceptPrivacyNotice = useSession((s) => s.acceptPrivacyNotice);
  const revokePrivacyNotice = useSession((s) => s.revokePrivacyNotice);
  const student = useSession((s) => s.student);
  const [mode, setMode] = useState<Mode>('signin');
  const [name, setName] = useState('');
  const [career, setCareer] = useState<UtsvCareer | undefined>(undefined);
  const [semester, setSemester] = useState<string | undefined>(undefined);
  const [group, setGroup] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [termsOverride, setTermsOverride] = useState<boolean | null>(null);
  const termsAccepted = termsOverride ?? privacyAccepted;
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const signup = mode === 'signup';
  const isTeacher = isTeacherEmail(email);
  const passwordHint =
    password.length > 0 && password.length < 8
      ? `Te faltan ${8 - password.length} ${8 - password.length === 1 ? 'carácter' : 'caracteres'} (mínimo 8)`
      : undefined;

  useEffect(() => {
    if (demo === '1') {
      if (!privacyAccepted) {
        router.replace('/privacy-gate?next=demo');
      } else {
        enterDemoMode();
        router.replace('/(tabs)/today');
      }
    }
  }, [demo, enterDemoMode, privacyAccepted]);

  // Navega cuando la sesión realmente existe (Firebase la confirma de forma asíncrona).
  useEffect(() => {
    if (student) router.replace('/');
  }, [student]);

  const togglePrivacy = (next: boolean) => {
    setTermsOverride(next);
    if (next) {
      void acceptPrivacyNotice();
      if (error.includes('Privacidad')) setError('');
    } else {
      void revokePrivacyNotice();
    }
  };

  const resolveEmailForAction = (): string | null => {
    const clean = email.trim().toLowerCase();
    if (!clean) {
      setError('1. Escribe tu matrícula o correo UTSV para continuar.');
      return null;
    }
    if (!clean.includes('@')) {
      const quick = completeEmail(clean);
      setError(`Falta el dominio. Toca "Usar @alumnos.utsv.edu.mx" o "Usar @utsv.edu.mx" abajo del correo.`);
      if (quick.length > 0) toast.info('Toca uno de los botones azules debajo del correo.');
      return null;
    }
    return clean;
  };

  const submit = async () => {
    setError('');
    if (!termsAccepted) {
      setError('Obligatorio: activa primero el selector de Aviso de Privacidad aquí abajo para poder ingresar.');
      return;
    }
    const resolvedEmail = resolveEmailForAction();
    if (!resolvedEmail) return;
    if (signup && name.trim().length < 3) {
      setError('Escribe tu nombre completo (mínimo 3 letras).');
      return;
    }
    if (signup && !isTeacher && !career) {
      setError(t.login.careerRequired);
      return;
    }
    if (signup && !isTeacher && !semester) {
      setError('Elige tu cuatrimestre actual (1° a 10°).');
      return;
    }
    if (password.length < 8) {
      setError(`La contraseña necesita al menos 8 caracteres (llevas ${password.length}).`);
      return;
    }
    setBusy(true);
    try {
      await acceptPrivacyNotice();
      if (signup) {
        await signUp({
          name,
          email: resolvedEmail,
          password,
          group: isTeacher ? '' : group,
          career: isTeacher ? undefined : career,
          semester: isTeacher ? undefined : semester,
        });
      } else await signIn({ email: resolvedEmail, password });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const resetPassword = async () => {
    const resolved = resolveEmailForAction();
    if (!resolved) {
      toast.info(t.login.resetNeedsEmail);
      return;
    }
    try {
      const sentTo = await sendPasswordReset(resolved);
      toast.success(t.login.resetSent(sentTo));
    } catch (e) {
      setError(errorText(e));
    }
  };

  const kb = useAndroidKeyboardPadding(insets.bottom);
  const { shellStyle } = useResponsive();
  return (
    <View onLayout={kb.onLayout} style={{ flex: 1, backgroundColor: c.background }}>
      <KeyboardAvoidingView style={{ flex: 1, paddingBottom: kb.paddingBottom }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{
            paddingTop: insets.top + space.xxxl,
            paddingBottom: insets.bottom + space.xxl,
            paddingHorizontal: space.xl,
          }}
          keyboardShouldPersistTaps="handled">
        <View style={[shellStyle(540), { gap: space.xl }]}>
        <Animated.View entering={FadeInDown.springify().damping(20)}>
          <FlashlyLogo size={58} orientation="horizontal" style={styles.brandContainer} />
        </Animated.View>

        <Card style={{ gap: space.sm }}>
          <Txt variant="headline">¿Quieres explorar antes de registrarte?</Txt>
          <Txt variant="footnote" color={c.secondary}>
            Entra al Modo Demo interactivo con datos de ejemplo. Nada se guarda en la nube.
          </Txt>
          <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
            <Button
              title="Probar Modo Demo"
              variant="primary"
              compact
              icon={<Play size={15} color={c.onTint} />}
              onPress={() => {
                if (!termsAccepted) {
                  setError('Para probar el Modo Demo primero activa el selector de Aviso de Privacidad abajo.');
                  toast.info('Activa primero el selector de Privacidad.');
                  return;
                }
                void acceptPrivacyNotice().then(() => {
                  enterDemoMode();
                  router.replace('/(tabs)/today');
                });
              }}
            />
            <Button
              title={t.login.guideButton}
              variant="tinted"
              compact
              icon={<Compass size={16} color={c.tint} />}
              onPress={() => router.push('/onboarding')}
            />
          </View>
        </Card>

        <Animated.View key={mode} entering={FadeIn.duration(220)} style={{ gap: space.sm }}>
          <Txt variant="largeTitle">{signup ? t.login.signUpTitle : t.login.signInTitle}</Txt>
          <Txt variant="body" color={c.secondary}>
            {signup ? t.login.signUpSubtitle : t.login.signInSubtitle}
          </Txt>
        </Animated.View>

        <PwaInstallBanner />

        <SegmentedControl<Mode>
          options={[
            { value: 'signin', label: t.login.signInTab },
            { value: 'signup', label: t.login.signUpTab },
          ]}
          value={mode}
          onChange={(value) => {
            setMode(value);
            setError('');
          }}
        />

        {appInfo.mode === 'demo' ? (
          <Card style={{ gap: 4 }}>
            <Txt variant="headline">{t.login.demoTitle}</Txt>
            <Txt variant="footnote" color={c.secondary}>
              {t.login.demoBody}
            </Txt>
          </Card>
        ) : null}

        <Animated.View layout={LinearTransition.springify().damping(20)} style={{ gap: space.lg }}>
          {signup ? (
            <Animated.View entering={FadeInDown.duration(220)}>
              <Field label={t.login.name} value={name} onChangeText={setName} placeholder={t.login.namePlaceholder} maxLength={PROFILE_LIMITS.name} autoComplete="name" textContentType="name" />
            </Animated.View>
          ) : null}
          <View style={{ gap: space.sm }}>
            <Field
              label={t.login.email}
              value={email}
              onChangeText={(value) => setEmail(value.replace(/\s/g, ''))}
              placeholder={t.login.emailPlaceholder}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              error={!!error}
              hint={signup && isTeacher ? t.login.teacherHint : undefined}
            />
            <EmailSuggestions email={email} onPick={setEmail} />
          </View>
          {signup && !isTeacher ? (
            <Animated.View entering={FadeInDown.duration(220)} style={{ gap: space.lg }}>
              <CareerPicker
                value={career}
                onChange={(picked) => {
                  setCareer(picked);
                  if (error) setError('');
                }}
                label={t.login.career.toUpperCase()}
                helperText={t.login.careerHint}
              />
              <Field
                label={t.login.group}
                value={group}
                onChangeText={setGroup}
                placeholder={t.login.groupPlaceholder}
                maxLength={PROFILE_LIMITS.group}
                autoCapitalize="characters"
              />
              <View style={{ gap: space.xs }}>
                <Txt variant="caption" color={c.secondary} style={{ fontWeight: '700', letterSpacing: 0.4 }}>
                  CUATRIMESTRE (1° A 10°)
                </Txt>
                <View style={styles.suggestions}>
                  {SEMESTER_VALUES.map((sem) => (
                    <ChoiceChip
                      key={sem}
                      label={sem}
                      selected={semester === sem}
                      onPress={() => {
                        setSemester(sem);
                        if (error) setError('');
                      }}
                    />
                  ))}
                </View>
              </View>
            </Animated.View>
          ) : null}
          <Field
            label={t.login.password}
            value={password}
            onChangeText={setPassword}
            placeholder={t.login.passwordPlaceholder}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoComplete={signup ? 'new-password' : 'current-password'}
            textContentType={signup ? 'newPassword' : 'password'}
            onSubmitEditing={submit}
            returnKeyType="go"
            hint={passwordHint}
            error={error || undefined}
            right={
              <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={10} accessibilityRole="button" accessibilityLabel={showPassword ? t.login.hidePassword : t.login.showPassword}>
                {showPassword ? <EyeOff size={20} color={c.secondary} /> : <Eye size={20} color={c.secondary} />}
              </Pressable>
            }
          />
        </Animated.View>

        {signup ? (
          <View style={styles.checklistWrap}>
            {[
              { ok: name.trim().length >= 3, label: 'Nombre' },
              { ok: email.includes('@') && isTeacherEmail(email) ? true : email.includes('@alumnos.utsv.edu.mx') || email.includes('@utsv.edu.mx'), label: 'Correo UTSV' },
              ...(!isTeacher
                ? [
                    { ok: Boolean(career), label: 'Carrera' },
                    { ok: Boolean(semester), label: 'Cuatri' },
                  ]
                : []),
              { ok: password.length >= 8, label: 'Clave 8+' },
              { ok: termsAccepted, label: 'Privacidad' },
            ].map((step) => (
              <View
                key={step.label}
                style={[
                  styles.checkPill,
                  {
                    backgroundColor: step.ok ? c.tintFill : c.fill,
                    borderColor: step.ok ? c.tint : c.separator,
                  },
                ]}>
                <Txt variant="caption" color={step.ok ? c.tint : c.secondary} style={{ fontWeight: '700' }}>
                  {step.ok ? '✓ ' : '○ '}
                  {step.label}
                </Txt>
              </View>
            ))}
          </View>
        ) : null}

        <View
          style={[
            styles.privacyBanner,
            {
              backgroundColor: termsAccepted ? c.tintFill : c.fill,
              borderColor: termsAccepted ? c.tint : c.separator,
            },
          ]}>
          <Pressable
            onPress={() => togglePrivacy(!termsAccepted)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: termsAccepted }}
            accessibilityLabel="Aceptar Aviso de Privacidad y Normas (obligatorio para ingresar)"
            style={styles.checkboxRow}>
            <View
              style={[
                styles.checkboxBox,
                {
                  borderColor: termsAccepted ? c.tint : c.secondary,
                  backgroundColor: termsAccepted ? c.tint : 'transparent',
                },
              ]}>
              {termsAccepted ? <Check size={14} color={c.onTint} strokeWidth={3} /> : null}
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt variant="subhead" style={{ fontWeight: '800' }}>
                Acepto el Aviso de Privacidad (Obligatorio)
              </Txt>
              <Txt variant="caption" color={c.secondary}>
                Necesario para ingresar o registrarte.
              </Txt>
            </View>
            <Switch
              value={termsAccepted}
              onValueChange={togglePrivacy}
              trackColor={{ false: c.separator, true: c.tint }}
              accessibilityLabel="Selector de Aviso de Privacidad"
            />
          </Pressable>
          <Pressable
            onPress={() => router.push('/terms')}
            accessibilityRole="button"
            style={{ paddingTop: 2, paddingLeft: 30, alignSelf: 'flex-start' }}>
            <Txt variant="caption" color={c.tint} style={{ textDecorationLine: 'underline', fontWeight: '700' }}>
              Leer Aviso de Privacidad y Normas completo
            </Txt>
          </Pressable>
        </View>

        <Button
          title={signup ? t.login.signUpTab : t.login.signInTab}
          onPress={submit}
          loading={busy}
        />

        {!signup ? (
          <Pressable onPress={resetPassword} accessibilityRole="button" style={styles.link}>
            <Txt variant="callout" color={c.tint}>
              {t.login.forgot}
            </Txt>
          </Pressable>
        ) : null}

        <SecurityTrustCard compact />
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  brandContainer: { marginBottom: space.sm },
  icon: { width: 72, height: 72 },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginLeft: 2 },
  checklistWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  checkPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, borderWidth: 1 },
  privacyBanner: { borderRadius: radius.lg, borderWidth: 1.5, paddingHorizontal: space.md, paddingVertical: space.sm },
  termsRow: { paddingVertical: space.xs, paddingHorizontal: space.sm },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.xs },
  checkboxBox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  link: { alignSelf: 'center', padding: space.sm },
});
