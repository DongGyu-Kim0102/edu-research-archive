// 샘플 데이터 파일입니다.
// 실제 자료로 바꾸고 싶다면 아래 내용을 수정하면 됩니다.

// ① 연구 자료 샘플 (논문, 강의안, 연구 노트 등)
export const sampleResources = [
  {
    id: 'r1',
    title: '생성형 AI 시대의 교육공학: 설계 원리와 쟁점',
    summary:
      '생성형 AI가 교수·학습 환경에 미치는 영향을 교육공학 관점에서 정리한 리뷰 논문입니다. 기술 수용 모형과 교수설계 모형을 비교합니다.',
    tags: ['교육공학', 'AI 리터러시', '논문'],
    type: '논문',
    year: 2025,
    link: 'https://www.kci.go.kr',
    linkLabel: '학술지 보기',
  },
  {
    id: 'r2',
    title: '백워드 설계(Backward Design) 기반 교수학습 설계 강의안',
    summary:
      '학습 목표 → 평가 계획 → 수업 활동 순서로 수업을 설계하는 방법을 실습 중심으로 정리한 학부 강의안입니다.',
    tags: ['교수학습 설계', '강의안'],
    type: '강의안',
    year: 2026,
    link: 'https://drive.google.com',
    linkLabel: 'Google Drive 열기',
  },
  {
    id: 'r3',
    title: '대학생 AI 리터러시 척도 개발을 위한 연구 노트',
    summary:
      '선행연구에서 추출한 AI 리터러시 구성 요소(이해·활용·윤리·비판적 평가)와 문항 초안, 전문가 타당도 검토 계획을 기록했습니다.',
    tags: ['AI 리터러시', '척도 개발', '연구 노트'],
    type: '연구 노트',
    year: 2026,
    link: 'https://drive.google.com',
    linkLabel: 'Google Drive 열기',
  },
  {
    id: 'r4',
    title: '플립러닝 수업에서의 학습 몰입과 자기조절학습 관계',
    summary:
      '플립러닝을 적용한 교양 수업 수강생 212명을 대상으로 학습 몰입이 자기조절학습에 미치는 영향을 분석한 학술대회 발표 자료입니다.',
    tags: ['교수학습 설계', '교육공학', '학술대회'],
    type: '발표 자료',
    year: 2024,
    link: 'https://www.riss.kr',
    linkLabel: 'RISS에서 보기',
  },
  {
    id: 'r5',
    title: '학습분석(Learning Analytics) 입문 독서 노트',
    summary:
      'LMS 로그 데이터를 활용한 학습 위험군 조기 예측 사례와 윤리적 고려사항을 정리했습니다. 대학원 세미나 자료로 활용합니다.',
    tags: ['교육공학', '학습분석', '연구 노트'],
    type: '연구 노트',
    year: 2025,
    link: 'https://scholar.google.com',
    linkLabel: 'Google Scholar 열기',
  },
]

// ② 아이디어·초고 샘플
// status: 'idea'(아이디어) | 'writing'(초고 작성중) | 'done'(완료)
export const sampleIdeas = [
  {
    id: 'i1',
    title: '[칼럼] 챗GPT 시대, 대학 글쓰기 수업은 무엇을 가르쳐야 하는가',
    content:
      '글쓰기 수업의 목표를 "결과물 작성"에서 "사고 과정의 설계"로 옮겨야 한다. 도입 사례, 학생 인터뷰 3건, 결론에서 평가 방식 제안.',
    category: '칼럼',
    status: 'writing',
    updatedAt: '2026-12-10',
  },
  {
    id: 'i2',
    title: '[논문] 교수자의 AI 활용 자기효능감 척도 타당화',
    content:
      '교수자 300명 대상 설문. 탐색적·확인적 요인분석 계획. 투고 후보 학술지: 교육공학연구, 열린교육연구.',
    category: '논문',
    status: 'idea',
    updatedAt: '2026-12-05',
  },
  {
    id: 'i3',
    title: '[강의] 신임 교수 대상 "처음 만드는 수업 설계" 워크숍',
    content:
      '90분 워크숍. 1) 학습 목표 쓰기 2) 평가 루브릭 만들기 3) 수업 흐름도 그리기. 활동지 PDF 배포.',
    category: '강의',
    status: 'done',
    updatedAt: '2026-11-28',
  },
  {
    id: 'i4',
    title: '[아이디어] 학생이 AI와 나눈 대화를 평가 자료로 쓰는 "프롬프트 포트폴리오"',
    content:
      '과제 제출 시 AI와의 대화 기록과 성찰 일지를 함께 제출. 평가 기준은 질문의 질, 검증 노력, 수정 과정.',
    category: '아이디어',
    status: 'idea',
    updatedAt: '2026-12-15',
  },
]

// 상태 코드 → 화면에 보여줄 한글 이름
export const statusLabels = {
  idea: '아이디어',
  writing: '초고 작성중',
  done: '완료',
}

// 분류 선택지
export const ideaCategories = ['아이디어', '논문', '칼럼', '강의']

// 자료 유형 선택지
export const resourceTypes = ['논문', '강의안', '연구 노트', '발표 자료', '기타']
