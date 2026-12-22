import React, { useRef, useState } from 'react';
import { Modal, Platform, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useTheme } from '../app';
import { Button } from './base';

type Opts = { time?: boolean; max?: Date };
/** Pemilih tanggal (dan jam). Android memakai dialog bawaan, iOS memakai lembar di bawah. */
export function useDateTimePicker() {
  const C = useTheme();
  const [ios, setIos] = useState<{ value: Date; opts: Opts } | null>(null);
  const resolver = useRef<((d: Date | null) => void) | null>(null);

  const pick = (initial: Date, opts: Opts = {}) =>
    new Promise<Date | null>((resolve) => {
      if (Platform.OS === 'android') {
        DateTimePickerAndroid.open({
          value: initial, mode: 'date', maximumDate: opts.max,
          onChange: (e, d) => {
            if (e.type !== 'set' || !d) return resolve(null);
            if (!opts.time) return resolve(d);
            DateTimePickerAndroid.open({
              value: d, mode: 'time', is24Hour: true,
              onChange: (e2, d2) => {
                if (e2.type !== 'set' || !d2) return resolve(null);
                const out = new Date(d);
                out.setHours(d2.getHours(), d2.getMinutes(), 0, 0);
                resolve(out);
              },
            });
          },
        });
      } else {
        resolver.current = resolve;
        setIos({ value: initial, opts });
      }
    });

  const done = (d: Date | null) => { setIos(null); resolver.current?.(d); resolver.current = null; };
  const node = ios ? (
    <Modal transparent animationType="slide" onRequestClose={() => done(null)}>
      <View style={{ flex: 1, backgroundColor: C.overlay, justifyContent: 'flex-end' }}>
        <View style={{ backgroundColor: C.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 18 }}>
          <DateTimePicker value={ios.value} mode={ios.opts.time ? 'datetime' : 'date'} display="spinner" maximumDate={ios.opts.max} onChange={(_, d) => d && setIos({ ...ios, value: d })} />
          <Button title="Pilih" onPress={() => done(ios.value)} />
          <Button title="Batal" kind="outline" onPress={() => done(null)} />
        </View>
      </View>
    </Modal>
  ) : null;
  return { pick, node };
}
