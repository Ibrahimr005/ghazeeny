import { Dimensions, Text, View } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { Colors } from '@/constants/colors';

type Props = {
  values: number[];
  labels: string[];
  unit?: string;
  title?: string;
};

export function WeightChart({ values, labels, unit = 'kg', title }: Props) {
  const width = Dimensions.get('window').width - 40;
  if (values.length === 0) {
    return (
      <View style={{ padding: 24 }}>
        <Text style={{ color: Colors.inkSecondary, textAlign: 'center' }}>
          No data yet — log your first check-in.
        </Text>
      </View>
    );
  }
  return (
    <View>
      {title ? (
        <Text
          style={{
            fontSize: 14,
            color: Colors.inkSecondary,
            fontWeight: '600',
            marginBottom: 8,
          }}
        >
          {title}
        </Text>
      ) : null}
      <LineChart
        data={{ labels, datasets: [{ data: values }] }}
        width={width}
        height={200}
        yAxisSuffix={unit}
        chartConfig={{
          backgroundColor: Colors.surface,
          backgroundGradientFrom: Colors.surface,
          backgroundGradientTo: Colors.surface,
          decimalPlaces: 1,
          color: (opacity = 1) => `rgba(0, 200, 150, ${opacity})`,
          labelColor: () => Colors.inkSecondary,
          propsForDots: { r: '4', strokeWidth: '2', stroke: Colors.primary },
          propsForBackgroundLines: { stroke: Colors.line },
        }}
        bezier
        style={{ borderRadius: 16 }}
      />
    </View>
  );
}
