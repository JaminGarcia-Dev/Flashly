import { Accessibility, Contrast, Eye, Headphones, Sparkles, Type, Volume2 } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { usePreferences } from '@/application/preferences-store';
import { toast } from '@/application/toast-store';
import { useResponsive } from '@/application/use-responsive';
import { radius, space, system, usePalette } from '@/constants/theme';
import {
  ACCESSIBILITY_PRESET_ORDER,
  ACCESSIBILITY_PRESETS,
  detectActiveAccessibilityPreset,
  type AccessibilityPresetId,
  type ColorVisionMode,
  type TextScalePreset,
} from '@/domain/accessibility';

import { ChoiceChip, Group, Row, SegmentedControl, SpeakButton, Txt } from '../ui';

/**
 * Panel completo de Accesibilidad e Inclusión Sensorial:
 * Ciegos (lector de pantalla + voz), Baja visión, Daltonismo y Modo Calma (TEA).
 */
export const AccessibilityGroup = () => {
  const c = usePalette();
  const { iconSize, textMultiplier } = useResponsive();
  const textScale = usePreferences((s) => s.textScale);
  const colorVisionMode = usePreferences((s) => s.colorVisionMode);
  const calmMode = usePreferences((s) => s.calmMode);
  const reduceMotion = usePreferences((s) => s.reduceMotion);
  const voiceReadAloud = usePreferences((s) => s.voiceReadAloud);
  const screenReaderHints = usePreferences((s) => s.screenReaderHints);

  const {
    setTextScale,
    setColorVisionMode,
    setCalmMode,
    setReduceMotion,
    setVoiceReadAloud,
    setScreenReaderHints,
    applyAccessibilityPreset,
  } = usePreferences.getState();

  const activePreset = detectActiveAccessibilityPreset({
    textScale,
    colorVisionMode,
    calmMode,
    reduceMotion,
    voiceReadAloud,
    screenReaderHints,
  });

  const handleSelectPreset = (presetId: AccessibilityPresetId) => {
    applyAccessibilityPreset(presetId);
    toast.success(`Perfil aplicado: ${ACCESSIBILITY_PRESETS[presetId].label}`);
  };

  const glyph = iconSize(18);
  const boxSize = Math.round(30 * (1 + (textMultiplier - 1) * 0.45));
  const boxStyle = { width: boxSize, height: boxSize, borderRadius: Math.max(8, Math.round(boxSize * 0.27)) };

  return (
    <Group
      title="Accesibilidad e Inclusión"
      footer="Estilos visuales, tamaño de texto, contraste AAA, Calma TEA y lectores de pantalla funcionan en app nativa y PWA; el botón Escuchar en voz funciona en Web y PWA (iPhone / Android / PC).">
      <View style={styles.block}>
        <View style={styles.blockHeader}>
          <View style={[styles.rowIcon, boxStyle, { backgroundColor: system.blue }]}>
            <Accessibility size={glyph} color="#FFFFFF" />
          </View>
          <View style={styles.headerText}>
            <Txt style={{ fontWeight: '700' }}>Perfiles rápidos (1 toque)</Txt>
            <Txt variant="caption" color={c.secondary}>
              {activePreset
                ? ACCESSIBILITY_PRESETS[activePreset].summary
                : 'Configuración personalizada activa'}
            </Txt>
          </View>
        </View>
        <View style={styles.presetsWrap}>
          {ACCESSIBILITY_PRESET_ORDER.map((presetId) => {
            const meta = ACCESSIBILITY_PRESETS[presetId];
            return (
              <ChoiceChip
                key={presetId}
                label={meta.shortLabel}
                selected={activePreset === presetId}
                onPress={() => handleSelectPreset(presetId)}
              />
            );
          })}
        </View>
      </View>

      <View style={styles.block}>
        <View style={styles.blockHeader}>
          <View style={[styles.rowIcon, boxStyle, { backgroundColor: system.orange }]}>
            <Type size={glyph} color="#FFFFFF" />
          </View>
          <View style={styles.headerText}>
            <Txt>Tamaño de texto</Txt>
            <Txt variant="caption" color={c.secondary}>
              Escala títulos, tarjetas, íconos y botones sin desbordar la pantalla
            </Txt>
          </View>
        </View>
        <SegmentedControl<TextScalePreset>
          options={[
            { value: 'normal', label: 'Normal' },
            { value: 'large', label: 'Grande' },
            { value: 'xlarge', label: 'Extra' },
          ]}
          value={textScale}
          onChange={setTextScale}
        />
      </View>

      <View style={styles.block}>
        <View style={styles.blockHeader}>
          <View style={[styles.rowIcon, boxStyle, { backgroundColor: system.indigo }]}>
            <Contrast size={glyph} color="#FFFFFF" />
          </View>
          <View style={styles.headerText}>
            <Txt>Contraste y daltonismo</Txt>
            <Txt variant="caption" color={c.secondary}>
              Alto contraste AAA o paleta segura sin confusión rojo-verde
            </Txt>
          </View>
        </View>
        <SegmentedControl<ColorVisionMode>
          options={[
            { value: 'default', label: 'Estándar' },
            { value: 'high_contrast', label: 'Contraste AAA' },
            { value: 'colorblind_safe', label: 'Daltonismo' },
          ]}
          value={colorVisionMode}
          onChange={setColorVisionMode}
        />
      </View>

      <Row
        icon={<Sparkles size={glyph} color="#FFFFFF" />}
        iconColor={system.teal}
        title="Modo Calma (TEA / Sensorial)"
        subtitle="Apaga neones y rebotes; colores suaves y lectura estable"
        right={
          <Switch
            value={calmMode}
            onValueChange={setCalmMode}
            trackColor={{ true: c.accentText }}
            accessibilityLabel="Modo Calma para autismo y confort sensorial"
          />
        }
      />

      <Row
        icon={<Volume2 size={glyph} color="#FFFFFF" />}
        iconColor={system.purple}
        title='Botón "Escuchar" en voz alta'
        subtitle="Lee avisos, momentos y dudas en Web y PWA (revisa volumen del teléfono)"
        right={
          <Switch
            value={voiceReadAloud}
            onValueChange={setVoiceReadAloud}
            trackColor={{ true: c.accentText }}
            accessibilityLabel="Lectura en voz alta de avisos y publicaciones"
          />
        }
      />

      <Row
        icon={<Eye size={glyph} color="#FFFFFF" />}
        iconColor={system.green}
        title="Movimiento reducido"
        subtitle="Suaviza animaciones de rebote en botones y pestañas"
        right={
          <Switch
            value={reduceMotion || calmMode}
            disabled={calmMode}
            onValueChange={setReduceMotion}
            trackColor={{ true: c.accentText }}
            accessibilityLabel="Movimiento reducido"
          />
        }
      />

      <Row
        icon={<Headphones size={glyph} color="#FFFFFF" />}
        iconColor={system.gray}
        title="Guías para lector y teclado"
        subtitle="Resalta el foco de navegación y añade descripciones extra"
        right={
          <Switch
            value={screenReaderHints}
            onValueChange={setScreenReaderHints}
            trackColor={{ true: c.accentText }}
            accessibilityLabel="Guías para lector de pantalla y teclado"
          />
        }
      />

      <View style={[styles.previewCard, { backgroundColor: c.fill, borderColor: c.separator }]}>
        <View style={styles.previewHead}>
          <Txt variant="subhead" style={{ fontWeight: '700', flexShrink: 1 }}>
            Prueba de lectura y voz
          </Txt>
          <SpeakButton
            id="settings-a11y-sample"
            alwaysShow
            text="Aviso de prueba Flashly UTSV. Esta es una vista previa accesible con lectura clara y alto contraste."
          />
        </View>
        <View style={styles.semanticDemo}>
          <View style={[styles.semanticPill, { backgroundColor: c.accentFill, borderColor: c.accentBorder }]}>
            <Txt variant="caption" color={c.accentText} style={{ fontWeight: '700' }}>
              ✓ Éxito / Activo
            </Txt>
          </View>
          <View style={[styles.semanticPill, { backgroundColor: c.fill, borderColor: c.danger }]}>
            <Txt variant="caption" color={c.danger} style={{ fontWeight: '700' }}>
              ⚠ Alerta / Borrar
            </Txt>
          </View>
        </View>
      </View>
    </Group>
  );
};

const styles = StyleSheet.create({
  block: {
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    gap: space.md,
  },
  blockHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  rowIcon: {
    flexShrink: 0,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.xs,
  },
  previewCard: {
    margin: space.md,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: space.sm,
  },
  previewHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  semanticDemo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  semanticPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    maxWidth: '100%',
  },
});
