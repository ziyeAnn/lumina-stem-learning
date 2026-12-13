import pandas as pd
import matplotlib.pyplot as plt
import numpy as np
df = pd.read_csv("experiment_table1_results.csv")
plt.style.use('seaborn-v0_8-whitegrid' if 'seaborn-v0_8-whitegrid' in plt.style.available else 'default')
fig, ax1 = plt.subplots(figsize=(9, 5), dpi=300)
models = df["Model / Architecture"]
f1_scores = df["F1-Score"].astype(float)
latencies = [float(x.split('±')[0].strip()) for x in df["Avg Latency (ms)"]]
x = np.arange(len(models))
width = 0.35
rects1 = ax1.bar(x - width/2, f1_scores, width, label='F1-Score', color='#4C72B0')
ax1.set_ylabel('F1-Score', color='#4C72B0', fontsize=12, fontweight='bold')
ax1.set_ylim(0.5, 1.0)
ax1.tick_params(axis='y', labelcolor='#4C72B0')
ax2 = ax1.twinx()
rects2 = ax2.plot(x + width/2, latencies, color='#C44E52', marker='o', linewidth=2.5, markersize=8, label='Avg Latency (ms)')
ax2.set_ylabel('Avg Latency (ms)', color='#C44E52', fontsize=12, fontweight='bold')
ax2.tick_params(axis='y', labelcolor='#C44E52')
plt.xticks(x, models, rotation=15, ha='right', fontsize=10)
plt.title("Algorithm Diagnostic Performance vs. System Response Latency", fontsize=14, pad=15)
fig.tight_layout()
plt.savefig("experiments/figure5_performance.png", dpi=300)
print("✅ 高清对比图已成功生成：experiments/figure5_performance.png！📸")
