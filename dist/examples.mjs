export const examples={
 tutoring:`# Fictional aliases. No real student records.
EVENT "Peer tutoring afternoon"

SLOT "14:00" CAPACITY 1
SLOT "14:30" CAPACITY 1
SLOT "15:00" CAPACITY 2

# Flexible requests can move to keep access open.
REQUEST "Student 01" PREFERS "14:00", "14:30"
REQUEST "Student 02" PREFERS "14:00"
REQUEST "Student 03" PREFERS "15:00", "14:30"
REQUEST "Student 04" PREFERS "15:00"
REQUEST "Student 05" PREFERS "14:30", "15:00"
REQUEST "Student 06" PREFERS "15:00"
REQUEST "Student 07" PREFERS "14:00", "15:00"`,
 repair:`EVENT "Community repair cafe"
SLOT "10:00" CAPACITY 2
SLOT "10:30" CAPACITY 2
SLOT "11:00" CAPACITY 2
REQUEST "Repair A" PREFERS "10:00", "10:30"
REQUEST "Repair B" PREFERS "10:00"
REQUEST "Repair C" PREFERS "10:00"
REQUEST "Repair D" PREFERS "10:30", "11:00"
REQUEST "Repair E" PREFERS "10:30"
REQUEST "Repair F" PREFERS "11:00"
REQUEST "Repair G" PREFERS "11:00"`,
 bottleneck:`# A small counterexample to first-fit allocation.
EVENT "Two students, two appointments"
SLOT "09:00" CAPACITY 1
SLOT "09:30" CAPACITY 1
REQUEST "Flexible student" PREFERS "09:00", "09:30"
REQUEST "Only available at nine" PREFERS "09:00"`
};
