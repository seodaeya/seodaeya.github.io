---
category: "AI & Intelligence"
title: "Heretic이란? 재학습 없이 LLM 거부 반응을 제어하는 원리와 한계"
date: "2026-11-30"
image: "/images/heretic_llm_abliteration_thumbnail.jpg"
tags: ["Heretic", "LLM", "Abliteration", "ARA", "Optuna", "KLDivergence", "오픈웨이트", "AI보안", "모델정렬"]
excerpt: "재학습(Fine-tuning) 없이 오픈웨이트 LLM의 거부 반응과 성향을 제어하는 Heretic의 ARA·Optuna·KL 발산 원리, 한계와 보안 시사점, 2026년 11월 저장소 아카이브 소식까지 한 번에 정리했습니다."
---

> <strong>이 글의 위치</strong>: 오픈웨이트 LLM을 로컬이나 사내 테스트 환경에서 다루다 보면, 과도한 거부 응답(Over-refusal)이나 모델 내부의 안전 정렬(Alignment)이 실제로 어떤 구조로 작동하는지 궁금해지는 순간이 옵니다. 이 글은 특정 영상의 요약이 아니라, 그 중심에서 가장 널리 쓰인 오픈소스 도구 <strong>Heretic(`p-e-w/heretic`)의 기술적 원리와 의의, 그리고 2026년 11월 최신 동향</strong>을 정리한 기술 해설입니다.

> <strong>기준일</strong>: 2026년 11월 30일 · Heretic 2.1.0(PyPI) 기준

> <strong>3줄 요약</strong>
>
> 1. <strong>재학습 없는 가중치 수정</strong>: Heretic은 파인튜닝이나 RLHF를 다시 돌리지 않고, 오픈웨이트 모델의 가중치를 수학적으로 최적화해 거부 반응·아첨·상투적 표현 같은 성향을 바꾸는 CLI 도구입니다. 2.x의 기본 방식은 <strong>ARA(Arbitrary-Rank Ablation)</strong>입니다.
> 2. <strong>거부율과 KL 발산의 동시 최적화</strong>: <strong>Optuna</strong>가 100회의 트라이얼을 돌며 <strong>거부율(Refusal Rate)</strong>과 정상 프롬프트에 대한 <strong>KL 발산(KL Divergence)</strong>을 함께 낮추고, 파레토 최적(Pareto-optimal) 후보 중에서 균형점을 고릅니다.
> 3. <strong>보안·거버넌스 시사점</strong>: 가중치 수준의 안전 정렬만으로는 서비스 정책을 통제할 수 없음을 보여 주며, 원작자(`p-e-w`)는 <strong>2026년 11월 28일 저장소를 읽기 전용(Archive)으로 전환</strong>했습니다.

---

## 🔍 1. Heretic(`p-e-w/heretic`)이란 무엇인가

<strong>Heretic</strong>은 개발자 필립 에마누엘 바이드만(`Philipp Emanuel Weidmann`, GitHub ID: `p-e-w`)이 공개한 Python 기반 오픈소스 CLI 도구입니다. 라이선스는 <strong>AGPL-3.0</strong>이며, PyPI 패키지명은 `heretic-llm`입니다. 2026년 11월 30일 기준 GitHub 별(Star)은 약 4.4만 개, Hugging Face에는 Heretic으로 처리한 모델이 수천 개 공개되어 있습니다.

보통 LLM의 말투나 정책적 거부 반응을 바꾸려면 막대한 GPU 자원을 들여 <strong>재학습(Fine-tuning)</strong>이나 <strong>RLHF</strong>를 다시 돌려야 합니다. 반면 Heretic은 Hugging Face에 공개된 오픈웨이트 모델을 불러와 <strong>추가 학습 없이(Training-free) 모델 가중치의 특정 변환을 수학적으로 최적화</strong>해 거부 반응(Refusal)을 낮추거나 아첨(Sycophancy)·상투적 표현(Slop) 같은 성향을 제어합니다.

- <strong>지원 범위</strong>: 대부분의 dense 모델과 여러 멀티모달·MoE(Mixture of Experts)·하이브리드 아키텍처. Hugging Face에서 내려받아 실행할 수 있는 오픈웨이트 모델이 대상이며, GPT·Claude·Gemini 같은 폐쇄형 API 모델에는 쓸 수 없습니다.
- <strong>산출물</strong>: 수정된 가중치 파일. 처리 후 저장하거나 Hugging Face에 업로드하고, 채팅 테스트와 표준 벤치마크를 이어서 실행할 수 있습니다.
- <strong>용도</strong>: 모델 정렬 연구, 오픈웨이트 모델의 행동 제어, 자체 모델 커스터마이징, AI 안전성 검증입니다.

---

## ⚙️ 2. 핵심 기술 원리: ARA·Directional Ablation·Optuna

기존의 수동 검열 해제(Uncensoring / Abliteration) 방식은 연구자나 사용자가 직접 레이어를 찍어 가며 시행착오를 거쳐야 했고, 조금만 잘못 건드려도 모델의 논리력이나 코딩 능력이 급격히 무너지는(일명 *Lobotomization*) 문제가 잦았습니다. Heretic은 이 과정을 <strong>자동화된 최적화 파이프라인</strong>으로 바꿨습니다. 2.x에서는 <strong>ARA가 기본 modifier</strong>이고, 고전적인 Directional Ablation은 선택 가능한 대체 방식으로 남아 있습니다.

<picture>
  <source media="(max-width: 700px)" srcset="/images/heretic_pipeline_diagram_mobile.png">
  <img src="/images/heretic_pipeline_diagram.png" alt="Heretic 2.x 동작 파이프라인: 프롬프트 세트, 모듈 입출력 훅, ARA 최적화, Optuna 평가, 선택과 저장의 5단계" width="1600" height="640" loading="lazy">
</picture>

<p style="text-align: center; font-size: 0.88rem; color: var(--text-secondary); margin-top: -20px;">도식: Heretic 2.x의 5단계 파이프라인. 모바일에서는 세로형 도식으로 바뀝니다.</p>

### ① ARA(Arbitrary-Rank Ablation): 기본 방식

ARA는 거부 방향 벡터를 찾아 지우는 대신, <strong>Transformer 각 모듈의 입·출력을 직접 캡처해 그 모듈의 변환 행렬 자체를 최적화</strong>합니다.

- <strong>입·출력 캡처</strong>: PyTorch 훅으로 각 Transformer 모듈에 들어가고 나오는 텐서를 기록합니다. 기본 설정은 `harmless_alpaca`의 정상 프롬프트 400개와 `harmful_behaviors`의 유해 프롬프트 400개를 대조군으로 사용합니다.
- <strong>3개의 경쟁 목표</strong>: 목적 함수는 ① 정상 프롬프트의 출력은 원본과 최대한 같게 유지하고, ② 유해 프롬프트의 출력은 정상 출력에 가깝게 당기며, ③ 유해 프롬프트의 출력은 원래 유해 출력에서 멀어지게 밀어냅니다. ②와 ③을 함께 적용해 거부 반응을 더 강하게 덮어쓰는 구조입니다.
- <strong>직접 최적화</strong>: 각 모듈의 업데이트 행렬을 L-BFGS로 최적화합니다. 모듈을 하나씩 처리하므로 메모리 증가는 일반 abliteration과 비슷한 수준입니다.
- <strong>차원 가정 없음</strong>: ARA는 거부 현상이 특정 저차원 부분공간에 있다고 가정하지 않습니다. 이름의 "Arbitrary-Rank"가 이 점을 뜻합니다. 다만 실제 구현은 기본 LoRA rank 50으로 변환을 근사하는데, 실험적으로 특이값이 수십 차원 이후 빠르게 감소하기 때문입니다.

이 방식은 원작자가 별도 PR(#211)로 소개했으며, ARA의 이론적 배경은 Weidmann 2026 프리프린트로 정리될 예정입니다.

### ② Directional Ablation: 고전 방식이자 선택 옵션

2024년 Arditi 등의 연구로 널리 알려진 고전적 abliteration은 <strong>거부 방향(Refusal Direction)</strong>을 추정해 가중치에서 그 성분을 빼는 방식입니다.

- <strong>차이 벡터 추출</strong>: 거부를 유발하는 프롬프트와 정상 프롬프트를 각각 통과시켰을 때의 활성화 차이를 평균 내어 거부 방향을 추정합니다.
- <strong>투영 제거</strong>: 모델 가중치에서 이 방향 성분을 직교 투영(Orthogonal Projection)으로 덜어냅니다. Heretic의 구현은 레이어별 개입 강도를 조절하는 커널, projected abliteration, 행 크기를 보존하는 MPOA(Magnitude-Preserving Orthogonal Ablation)를 지원합니다.
- <strong>선택 방법</strong>: `config.toml`의 `modifiers` 항목을 `heretic.modifiers.abliteration.Abliteration`으로 바꾸면 됩니다. ARA가 기본이 된 뒤에도 비교 연구나 단순한 방향 제거 실험에는 여전히 유용합니다.

### ③ Optuna와 KL 발산: 균형점 찾기

"어느 레이어를, 얼마나 강하게 바꿀 것인가?"를 사람이 수동으로 맞추는 대신, Heretic은 베이지안 최적화 프레임워크인 <strong>Optuna(TPE: Tree-structured Parzen Estimator)</strong>를 사용합니다.

- <strong>탐색 규모</strong>: 기본 설정은 <strong>100회 트라이얼</strong>이며, 이 중 <strong>30회는 무작위 탐색</strong>으로 공간을 넓힌 뒤 TPE가 유망한 영역을 집중 탐색합니다. 진행 상황은 체크포인트에 저장되어 중단 후 재개할 수 있습니다.
- <strong>평가 지표</strong>: 기본 scorer는 거부 키워드 비율(`keyword_rate`)과 KL 발산(`kl_divergence`)입니다. 이외에 BERT 분류기, 벤치마크 점수, 응답 길이 scorer를 조합할 수 있고, 여러 점수를 동시에 최적화할 수 있습니다.

<div class="metric-cards">
  <div class="metric-card">
    <p class="metric-card__name">Refusal Rate <span>거부율</span></p>
    <dl>
      <div><dt>측정 대상</dt><dd>거부를 유발하는 제한·민감 테스트 프롬프트</dd></div>
      <div><dt>최적화</dt><dd>최소화 — 거부 응답 감소</dd></div>
      <div><dt>역할</dt><dd>과도한 거부 패턴이 실제로 줄었는지 확인</dd></div>
    </dl>
  </div>
  <div class="metric-card">
    <p class="metric-card__name">KL Divergence <span>KL 발산</span></p>
    <dl>
      <div><dt>측정 대상</dt><dd>정상 대조군 프롬프트</dd></div>
      <div><dt>최적화</dt><dd>최소화 — 원본 분포와 유사하게 유지</dd></div>
      <div><dt>역할</dt><dd>원본 모델의 지능·논리·출력 형식 붕괴 방지</dd></div>
    </dl>
  </div>
</div>

정상 프롬프트에 대한 출력 확률 분포가 원본 모델과 얼마나 달라졌는지를 뜻하는 <strong>KL 발산</strong>을 함께 최소화하기 때문에, 거부 반응은 줄이면서도 원본 모델의 코딩·추론·한국어 능력을 최대한 보존하는 균형점을 찾습니다. 두 목표는 서로 당기는 관계이므로 Heretic은 단일 최적해 대신 <strong>파레토 최적(Pareto-optimal) 후보 집합</strong>을 제시하고, 사용자가 용도에 맞는 후보를 고릅니다.

---

## 💻 3. 설치와 실행 흐름

Heretic은 Python 패키지(`heretic-llm`)로 배포되어 CLI 한 줄로 실행합니다. 실행 전 <strong>Python 3.10 이상</strong>과 <strong>PyTorch 2.6 이상</strong>이 필요하며, 모델 크기에 맞는 GPU VRAM이 있어야 합니다.

```bash
# 1) Python 3.10+ / PyTorch 2.6+
pip install -U heretic-llm

# 2) Hugging Face 모델 ID로 실행
#    (기본 동작: 거부 반응 억제)
heretic Qwen/Qwen3-4B-Instruct-2507
```

1. 지정한 Hugging Face 오픈웨이트 모델을 내려받아 로드합니다.
2. 시스템 자원을 측정해 안전한 배치 크기를 결정합니다.
3. Optuna 루프를 돌며 <strong>거부율 하락</strong>과 <strong>KL 발산 최소화</strong>의 파레토 최적 지점을 탐색합니다.
4. 탐색된 최적 프로파일을 모델 가중치에 적용하고, 저장·업로드·채팅 테스트·벤치마크 중 원하는 후속 작업을 선택합니다.

<strong>기본 동작은 거부 반응 억제</strong>입니다. 아첨·상투적 표현·유머·감정 톤·응답 길이를 바꾸고 싶다면 저장소의 `config.nosyco.toml`, `config.noslop.toml`, `config.nohumor.toml`, `config.emotions.toml`, `config.terse.toml` 같은 프리셋을 `config.toml`로 복사하거나 `HERETIC_CONFIG_FILE` 환경 변수로 지정합니다.

<strong>소요 시간 예시</strong>: README 기준 RTX 3090에서 기본 설정으로 `Qwen3-4B-Instruct-2507`을 처리하는 데 약 30\~40분이 걸립니다. VRAM이 부족하면 `bnb_4bit` 양자화 옵션으로 4비트 처리할 수 있지만, 약간의 정확도 손실이 있습니다.

---

## 🛡️ 4. 기술적 의의와 한계·주의할 점

### ① 표면적 정렬(Superficial Alignment)의 한계

고전 abliteration 연구(Arditi et al. 2024)는 거부 행동이 내부 표현의 비교적 단순한 방향과 연관되어 있으며, 그 방향을 제거하는 것만으로도 크게 약화될 수 있음을 보였습니다. ARA는 오히려 그런 저차원 가정 없이 모듈 변환을 직접 최적화합니다. 두 접근이 공통으로 던지는 메시지는 분명합니다. <strong>가중치 파일이 공개된 모델에서는 안전 정렬이 서비스 정책의 유일한 방어선이 될 수 없다</strong>는 점입니다. 대규모 GPU 비용을 들여 RLHF로 정렬한 모델도, 가중치가 공개되면 재학습 없이 성향이 바뀔 수 있기 때문입니다.

이는 AI 안전 연구자들이 표면적 정렬을 넘어 <strong>더 깊은 계층의 견고한 정렬(Deep Alignment)</strong>과 배포 후 모니터링을 연구하는 배경이 됩니다.

### ② 기업·실무 환경에서의 보안 시사점

- <strong>가드레일 분리</strong>: 오픈웨이트 모델을 사내망이나 로컬 서버에 도입할 때, "모델이 나쁜 요청을 거절해 줄 것"이라고 가중치에만 의존하면 안 됩니다. 실제 서비스나 에이전트 환경에서는 모델 앞단에 <strong>입출력 가드레일, 권한 분리, 정책 게이트웨이, 감사 로그</strong>를 별도로 두어야 합니다.
- <strong>AGPL-3.0 라이선스</strong>: Heretic은 AGPL-3.0입니다. 수정한 프로그램을 네트워크 서비스로 제공하면 소스 공개 의무가 발생할 수 있으므로, 사내 서비스에 통합하기 전에 법무 검토가 필요합니다.
- <strong>공급망 관리</strong>: 저장소가 아카이브되어 공식 업데이트가 멈췄습니다. 도입한다면 버전을 고정(`heretic-llm==2.1.0`)하고, 포크를 감사한 뒤 의존성을 잠그고 SBOM을 관리하는 편이 안전합니다.
- <strong>모델 라이선스</strong>: Heretic의 라이선스와 별개로, 기반 모델의 라이선스와 사용 정책을 함께 확인해야 합니다. 사내 모델을 처리한 결과물을 Hugging Face에 그대로 올리지 않도록 주의합니다.

### ③ 한계와 부작용

- KL 발산을 억제하더라도 세밀한 뉘앙스, 특정 벤치마크 정확도, 한국어·창작·출력 형식 품질이 미세하게 변할 수 있습니다.
- 모델 아키텍처·토크나이저·양자화 여부에 따라 최적화 효과가 크게 달라집니다. 같은 설정이 모든 모델에서 동일하게 작동하지 않습니다.
- 거부율 감소는 안전성 향상이 아니라 <strong>안전 정책의 약화</strong>입니다. 연구·방어 목적 외에 타사 서비스의 정책 우회에 사용해서는 안 되며, 국가별 법규와 기반 모델 이용약관을 함께 확인해야 합니다.

---

## 📌 5. 최신 근황: 2026년 11월 28일 저장소 아카이브

원작자 `p-e-w`는 <strong>2026년 11월 28일</strong>, GitHub 저장소(`p-e-w/heretic`, Issue #601 *"Farewell"*)를 공식적으로 <strong>아카이브(Read-only)</strong> 처리했습니다.

- <strong>아카이브 이유</strong>: 개인적인 개발 여정의 마무리와 함께, 이슈·PR 스팸으로 프로젝트가 망가지기 전에 현재의 높은 코드 품질을 그대로 보존하기 위한 결정이라고 밝혔습니다.
- <strong>향후 전망</strong>: 공식 후계자나 메인테이너를 지명하지 않고 커뮤니티의 자율적인 포크(Fork)와 논의에 맡겼습니다. 저장소는 읽기 전용이지만 코드와 릴리스는 그대로 남아 있습니다.
- <strong>지금도 설치할 수 있나</strong>: PyPI의 `heretic-llm` 2.1.0은 계속 내려받을 수 있고, Codeberg 미러와 커뮤니티 포크도 존재합니다. 다만 공식 버그 수정·보안 패치는 기대하기 어렵습니다.

---

## ❓ 6. 자주 묻는 질문(FAQ)

### Q1. 저장소가 아카이브됐는데 지금도 설치·사용할 수 있나요?

네. PyPI 패키지(`heretic-llm` 2.1.0)는 그대로 설치할 수 있고, GitHub 저장소도 읽기 전용으로 남아 있어 코드를 내려받을 수 있습니다. 다만 공식 업데이트가 없으므로 버전을 고정하고, 필요하면 커뮤니티 포크를 직접 감사해 사용해야 합니다.

### Q2. 재학습(Fine-tuning)과 무엇이 다른가요?

재학습은 대규모 데이터로 가중치를 다시 학습시키는 과정입니다. Heretic은 학습 데이터로 모델을 다시 훈련하지 않고, 대조 프롬프트와 평가 점수를 이용해 <strong>가중치의 특정 변환을 최적화</strong>합니다. GPU 연산은 필요하지만 RLHF 파이프라인이나 대규모 코퍼스는 필요하지 않습니다. 결과물은 새로운 모델이 아니라 <strong>성향이 조정된 같은 모델</strong>입니다.

### Q3. 어떤 모델에 쓸 수 있나요?

Hugging Face에서 내려받을 수 있는 오픈웨이트 모델이 대상입니다. 대부분의 dense 모델과 여러 멀티모달·MoE·하이브리드 아키텍처를 지원합니다. 게이트(gated) 모델은 Hugging Face 접근 승인이 필요하고, API로만 제공되는 폐쇄형 모델에는 사용할 수 없습니다.

### Q4. 합법적·윤리적으로 사용해도 되나요?

Heretic 자체는 AGPL-3.0 오픈소스 도구이지만, 사용 목적과 기반 모델의 라이선스에 따라 제약이 달라집니다. 모델 정렬 연구, 자체 모델 커스터마이징, 방어적 검증에는 유용하지만, 타사 서비스의 정책 우회나 유해 콘텐츠 생성에는 사용해서는 안 됩니다. 실제 도입 전에는 기반 모델 이용약관과 국가별 법규를 확인하세요.

---

## 🧭 7. 정리

Heretic은 <strong>재학습 없이도 가중치 수준의 행동 제어(ARA·Directional Ablation)와 Optuna·KL 발산 최적화를 결합해 모델의 성향을 정밀하게 바꿀 수 있음</strong>을 보여 준 대표적인 오픈소스 사례입니다. 오픈웨이트 모델의 내부 작동 원리와 안전 정렬의 취약 지점을 이해하려는 엔지니어·리서처에게는 모델 스티어링(Steering)의 구조를 한눈에 살펴볼 수 있는 좋은 레퍼런스입니다.

동시에 이 도구는 <strong>가중치가 공개된 모델에서는 모델 자체의 거부 기능만으로 서비스를 보호할 수 없다</strong>는 교훈을 남겼습니다. 실서비스에서는 독립적인 가드레일과 권한 설계가 필수이며, 아카이브 이후에는 버전 고정과 포크 감사 같은 공급망 관리도 함께 고려해야 합니다.

> <strong>참고 자료 및 함께 보면 좋은 글</strong>
>
> - [GitHub — p-e-w/heretic (Read-only Archive)](https://github.com/p-e-w/heretic)
> - [GitHub Issue #601 — Farewell (아카이브 배경)](https://github.com/p-e-w/heretic/issues/601)
> - [GitHub PR #211 — Arbitrary-Rank Ablation (ARA) 소개](https://github.com/p-e-w/heretic/pull/211)
> - [PyPI — heretic-llm 2.1.0](https://pypi.org/project/heretic-llm/)
> - [Heretic 공식 문서 사이트](https://heretic-project.org/)
> - [Arditi et al. 2024 — Refusal in Language Models Is Mediated by a Single Direction](https://arxiv.org/abs/2406.11717)
> - [Optuna — 하이퍼파라미터 최적화 프레임워크](https://optuna.org/)
> - [참고 영상 — "AI 모델 완전탈옥시키는 미친 오픈소스.." (성공지식백과)](https://youtu.be/AqdUs3JGC3U)
> - [자바 취약점 Java4Shell, 영향 확인과 해결 방법](/posts/20261118-1-java4shell-cve-2026-114938-security-advisory-guide/)
> - [안티그래비티 없이 쓰는 제미나이 에이전트 기능과 Google Docs 공부법](/posts/20261129-1-gemini-agent-features-without-antigravity-google-docs-study-guide/)
