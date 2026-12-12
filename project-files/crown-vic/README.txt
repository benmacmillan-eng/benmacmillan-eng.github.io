README:

This code simulates the dashboard of a 2011 Crown Vic p71. The throttle, brakes, gears are all user adjustable and it simulates those inputs on a speedometer and tachometer. The code also shows trip distance and 0-60 times.

How to run —> unzip MacMillan_Option_C_Final and open “finalforprogramming.mlapp” in MATLAB. Click Run, this will open the app. Click “Start Engine” and select desired gear on gear knob and raise throttle to desired percentage. Braking is available at any time. The shift light will indicate yellow when close to redline and red at redline: upshift here. The program will prevent downshifts that exceed redline. Note: sound uses audiostreamer, so MATLAB's Audio Toolbox may be neccessary to instal. 

Custom feature: If the “road view” button is pressed it will swap the 0-60 table for a cartoony representation of acceleration and speed. There are a couple different chronological stillframes that the program has access to; they heavily blur together depending on speed and acceleration to represent the act of moving. Think StarWars hyper-space. 

Built in MATLAB functions: Many MATLAB functions were used in this app. readtable loads the car specs and 0-60 times. writetable saves the 0-60 times when app closes. timer updates the simulation every 0.05 seconds. plot and fill draws the gauges, and cosd and sind position the needles. The road view feature uses imread and image to load and display the screenshots. For sound, sin and randn generates engine tones and audioplayer was used for the limiter beep. uialert drives the downshift protection alert. 

Sources:

Vehicle specifications:
Cylinders, torque, horsepower, number of gears
https://www.jdpower.com/cars/2011/ford/police-interceptor/sedan-4d-police-interceptor/specs

Gear ratios, mass, size, tires:
https://www.ifixit.com/Document/bvSj3BveQBFFW1jK/2011-Police-Brochure.pdf?referrer=wiki%3A652205

Idle and drag:
“Option C: Drivetrain Dashboard” handout

Road View images:
I captured the road frames from Assetto Corsa.

Physics and audio
The drivetrain equations and engine firing-frequency formula came from the “Option C: Drivetrain Dashboard” handout. App generated engine sound and limiter beep in MATLAB.