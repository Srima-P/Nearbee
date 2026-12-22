INSERT INTO states (name) VALUES ('Tamil Nadu');

INSERT INTO districts (state_id, name)
SELECT s.id, d
FROM states s,
unnest(ARRAY[
  'Ariyalur','Chengalpattu','Chennai','Coimbatore','Cuddalore','Dharmapuri',
  'Dindigul','Erode','Kallakurichi','Kancheepuram','Kanniyakumari','Karur',
  'Krishnagiri','Madurai','Mayiladuthurai','Nagapattinam','Namakkal','Nilgiris',
  'Perambalur','Pudukkottai','Ramanathapuram','Ranipet','Salem','Sivaganga',
  'Tenkasi','Thanjavur','Theni','Thoothukudi','Tiruchirappalli','Tirunelveli',
  'Tirupathur','Tiruppur','Tiruvallur','Tiruvannamalai','Tiruvarur','Vellore',
  'Viluppuram','Virudhunagar'
]) AS d
WHERE s.name = 'Tamil Nadu';

INSERT INTO cities (district_id, name)
SELECT id, name FROM districts
WHERE name IN ('Chennai','Coimbatore','Madurai','Salem','Erode','Namakkal','Tiruchirappalli');

INSERT INTO categories (name) VALUES
  ('Restaurants'), ('Groceries'), ('Healthcare'), ('Education'),
  ('Home services'), ('Textiles'), ('Automobile'), ('Beauty');