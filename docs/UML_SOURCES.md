# UML Diagram Sources (PlantUML)

Paste these into [plantuml.com](https://www.plantuml.com/plantuml/) or render with `plantuml -tsvg file.puml`.

## 1. Context diagram

```plantuml
@startuml context
left to right direction
actor Admin
actor Teacher
actor Student
rectangle "SmartAttend System" as Sys
Admin --> Sys : manage users/groups/classrooms
Teacher --> Sys : run sessions, view attendance
Student --> Sys : submit attendance (QR + sound)
@enduml
```

## 2. Use case diagram

```plantuml
@startuml usecase
left to right direction
actor Admin
actor Teacher
actor Student

rectangle SmartAttend {
  Admin --> (Manage users)
  Admin --> (Manage classrooms)
  Admin --> (Manage groups)
  Admin --> (Import students from Excel)
  Admin --> (Export attendance reports)

  Teacher --> (View groups)
  Teacher --> (Create session)
  Teacher --> (Activate session)
  Teacher --> (Broadcast QR and sound)
  Teacher --> (End session)
  Teacher --> (View attendance history)

  Student --> (Login)
  Student --> (Scan QR)
  Student --> (Capture ultrasonic token)
  Student --> (Submit attendance)
  Student --> (View own attendance history)
}
@enduml
```

## 3. Activity diagram — Student scan

```plantuml
@startuml activity_student
start
:Open SmartAttend app;
:Pick group with active session;
:Camera scans QR code;
fork
  :Microphone captures ultrasonic token;
fork again
  :QR payload decoded;
end fork
:Build device fingerprint;
:POST /attendance/submit;
if (Response status) then (PRESENT)
  :Show green tick "Attendance recorded";
elseif (FLAGGED) then (partial)
  :Show amber "Recorded (QR only)";
else (rejected)
  :Show red error with reason;
endif
stop
@enduml
```

## 4. Activity diagram — Teacher session lifecycle

```plantuml
@startuml activity_teacher
start
:Login to dashboard;
:Choose group + classroom;
:Create session;
:Activate session;
repeat
  :Server emits rotating token (every 10s);
  :QR rendered on projector;
  :Sound token broadcast via speakers;
  :Students arrive, live list updates;
repeat while (Session active?) is (yes)
->no;
:End session;
:Server marks absentees;
:Export report (optional);
stop
@enduml
```

## 5. Sequence diagram — Attendance submission

```plantuml
@startuml seq_attendance
actor Student
participant "Android App" as App
participant "API" as API
database DB
Student -> App : open scan screen
App -> App : scan QR + capture sound (~1s)
App -> API : POST /attendance/submit
API -> DB : find session (ACTIVE?)
API -> DB : check enrollment
API -> DB : check duplicate
API -> API : HMAC verify QR & sound
alt valid
  API -> DB : insert AttendanceRecord
  API --> App : 201 {status, score}
  App --> Student : "Attendance recorded"
else invalid
  API --> App : 400 or 409
  App --> Student : error
end
@enduml
```

## 6. Sequence diagram — Session lifecycle

```plantuml
@startuml seq_session
actor Teacher
participant Web
participant API
database DB
Teacher -> Web : create session
Web -> API : POST /sessions
API -> DB : insert (state=CREATED, secret)
API --> Web : 201 session
Teacher -> Web : activate
Web -> API : POST /sessions/:id/activate
API -> DB : update state=ACTIVE
Web -> API : GET /sessions/:id/qr-stream (SSE)
loop every 10s
  API --> Web : event: token {qrPayload, soundToken}
  Web -> Web : render QR + ggwave emit
end
Teacher -> Web : end session
Web -> API : POST /sessions/:id/end
API -> DB : update state=ENDED, mark absentees
API --> Web : summary
@enduml
```

## 7. Class diagram

```plantuml
@startuml class
class User {
  +id: String
  +email: String
  +role: Role
  +passwordHash: String
}
class Student {
  +id: String
  +studentNo: String
}
class Classroom {
  +id: String
  +name: String
  +capacity: Int
}
class Group {
  +id: String
  +name: String
}
class Session {
  +id: String
  +startAt: DateTime
  +endAt: DateTime
  +state: SessionState
  +secret: String
}
class AttendanceRecord {
  +id: String
  +qrValid: Boolean
  +soundValid: Boolean
  +verificationScore: Int
  +status: Status
  +deviceFingerprint: String
}

User "1" -- "0..1" Student
User "1" -- "*" Group : teaches
Group "*" -- "*" Student
Group "1" -- "*" Session
Classroom "1" -- "*" Session
Session "1" -- "*" AttendanceRecord
Student "1" -- "*" AttendanceRecord
@enduml
```

## 8. ERD

```plantuml
@startuml erd
entity users {
  * id : text <<pk>>
  --
  email : text <<uk>>
  password_hash : text
  role : text
  full_name : text
}
entity students {
  * id : text <<pk>>
  --
  user_id : text <<fk,uk>>
  student_no : text <<uk>>
}
entity classrooms {
  * id : text <<pk>>
  --
  name : text <<uk>>
  capacity : int
}
entity groups {
  * id : text <<pk>>
  --
  name : text
  teacher_id : text <<fk>>
}
entity group_students {
  * group_id : text <<pk,fk>>
  * student_id : text <<pk,fk>>
}
entity sessions {
  * id : text <<pk>>
  --
  group_id : text <<fk>>
  classroom_id : text <<fk>>
  start_at : datetime
  end_at : datetime
  state : text
  secret : text
  created_by_id : text <<fk>>
}
entity attendance_records {
  * id : text <<pk>>
  --
  session_id : text <<fk>>
  student_id : text <<fk>>
  submitted_at : datetime
  qr_valid : bool
  sound_valid : bool
  verification_score : int
  device_fingerprint : text
  status : text
  reason : text
}

users ||--o| students
users ||--o{ groups
groups ||--o{ group_students
students ||--o{ group_students
groups ||--o{ sessions
classrooms ||--o{ sessions
sessions ||--o{ attendance_records
students ||--o{ attendance_records
@enduml
```

## 9. State machine — Session

```plantuml
@startuml state_session
[*] --> CREATED
CREATED --> ACTIVE : activate()
ACTIVE --> ENDED : end()
ACTIVE --> ACTIVE : token rotates every 10s
ENDED --> [*]
CREATED --> ENDED : cancel()
@enduml
```
