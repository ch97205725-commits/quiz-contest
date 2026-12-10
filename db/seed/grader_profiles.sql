-- grader_profiles.sql — 채점용 계정 5개의 qz_profiles 행 (공고 4.2절 1번, PLAN S3)
-- 로그인 정보(auth.users)는 사용자가 Supabase 대시보드에서 Auto Confirm으로 만들었다.
-- 이 파일에는 비밀번호가 없다. 이메일로 auth.users.id를 찾아 프로필만 넣는다.
-- 여러 번 실행해도 결과가 같다(이미 있으면 건너뜀).

insert into public.qz_profiles (user_id, display_name, role)
select u.id, g.display_name, g.role
from (values
  ('haewoong150+setter1@gmail.com', '출제자1', 'setter'),
  ('haewoong150+setter2@gmail.com', '출제자2', 'setter'),
  ('haewoong150+player1@gmail.com', '응시자1', 'player'),
  ('haewoong150+player2@gmail.com', '응시자2', 'player'),
  ('haewoong150+player3@gmail.com', '응시자3', 'player')
) as g(email, display_name, role)
join auth.users u on lower(u.email) = g.email
on conflict (user_id) do nothing;
