import { Check, GraduationCap, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useSession } from '@/application/session-store';
import { toast } from '@/application/toast-store';
import { useResponsive } from '@/application/use-responsive';
import { CareerPicker } from '@/components/career-picker';
import { Button, Card, ChoiceChip, IconButton, Txt } from '@/components/ui';
import { radius, space, usePalette } from '@/constants/theme';
import type { UtsvCareer } from '@/domain/academic-support';
import { needsAcademicProfileUpdate, normalizeSemester, SEMESTER_VALUES } from '@/domain/student';

/** Aviso para cuentas existentes sin carrera o sin cuatrimestre normalizado (1°–10°). */
export const AcademicUpdateBanner = () => {
  const c = usePalette();
  const { iconSize } = useResponsive();
  const student = useSession((s) => s.student);
  const updateProfile = useSession((s) => s.updateProfile);

  const [dismissed, setDismissed] = useState(false);
  const [pickedCareer, setPickedCareer] = useState<UtsvCareer | undefined>(undefined);
  const [pickedSemester, setPickedSemester] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);

  const career = student?.career ?? pickedCareer;
  const semester = pickedSemester ?? normalizeSemester(student?.semester);

  if (!student || dismissed || !needsAcademicProfileUpdate(student)) return null;

  const handleSave = async () => {
    if (!career || !semester) {
      toast.error('Selecciona tu carrera y cuatrimestre (1° a 10°).');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ career, semester });
      toast.success(`Perfil actualizado: ${semester} Cuatrimestre`);
    } catch {
      toast.error('No se pudo actualizar tu información académica.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card style={[styles.card, { backgroundColor: c.card, borderColor: c.tint }]}>
      <View style={styles.headerRow}>
        <View style={[styles.iconBox, { backgroundColor: c.tintFill }]}>
          <GraduationCap size={iconSize(20)} color={c.tint} />
        </View>
        <View style={styles.titleCol}>
          <Txt variant="headline" style={{ fontWeight: '800' }}>
            Actualiza tu carrera y cuatrimestre
          </Txt>
          <Txt variant="caption" color={c.secondary}>
            Elige tu programa y cuatrimestre actual (1° a 10°) para filtrar avisos y tutorías de tu nivel.
          </Txt>
        </View>
        <IconButton
          icon={<X size={iconSize(16)} color={c.secondary} />}
          label="Recordar después"
          onPress={() => setDismissed(true)}
          size={32}
        />
      </View>

      {!student.career ? (
        <CareerPicker
          value={career}
          onChange={setPickedCareer}
          label="TU CARRERA UTSV"
          helperText="Necesaria para filtrar eventos, chat de carrera y Apoyo Escolar."
        />
      ) : null}

      <View style={{ gap: space.xs }}>
        <Txt variant="caption" color={c.secondary} style={{ fontWeight: '700' }}>
          CUATRIMESTRE ACTUAL (1° A 10°)
        </Txt>
        <View style={styles.semesterGrid}>
          {SEMESTER_VALUES.map((sem) => (
            <ChoiceChip
              key={sem}
              label={sem}
              selected={semester === sem}
              onPress={() => setPickedSemester(sem)}
            />
          ))}
        </View>
      </View>

      <Button
        title="Guardar datos académicos"
        onPress={handleSave}
        loading={saving}
        disabled={!career || !semester}
        icon={<Check size={16} color={c.onTint} />}
        compact
      />
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: space.lg,
    gap: space.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.sm,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  semesterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
});
