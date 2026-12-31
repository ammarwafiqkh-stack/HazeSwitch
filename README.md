# HazeSwitch

A web app that helps teachers decide where PE should happen when the air is hazy. It covers Malaysia and Singapore.

- **Live** shows the latest saved official reading for the chosen area and what the country's school rule says.
- **Demo** uses sample readings only.
- **Hostel** turns the reading, its trend and where the student is (At Home or In Hostel) into one mode and a message for parents, with a Saya Faham ("I understand") button. The press stays on that phone unless the parent sends the reply. The modes are HazeSwitch's own.
- **Rules** lists the rules the app follows and their sources.

HazeSwitch is a student project, not an official service. It only recommends: the school and the ministry decide.

## How the readings update

`refresh.py` runs about once an hour through GitHub Actions, saves `site/readings.json` and publishes the `site` folder. Runs can be late or missed. If a source cannot be read, the last good readings stay, with their own times. The app gives no advice from a reading more than three hours old.

## Sources of the readings

- Malaysia: Department of Environment Malaysia, [MyEQMS](https://eqms.doe.gov.my/APIMS/main)
- Singapore: National Environment Agency, through [data.gov.sg](https://data.gov.sg), under the Open Data Licence

The readings belong to these agencies.
