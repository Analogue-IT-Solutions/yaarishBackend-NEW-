const CastAndCrew = require('../../Models/beatTheBox/Cast');
const Movie = require('../../Models/beatTheBox/Movie');

module.exports = {
    createCast : async (req, res) => {
        try {
            const { originalName, nameInMovie, movieId } = req.body;
        
            if (!originalName || !nameInMovie) {
              return res.status(400).json({ message: 'Original name is required.' });
            }

            const castPhoto = req.files ? req.files.castPhoto : null;
                  if (!castPhoto) {
                    return res.status(400).json({ message: 'Invalid castsphoto' })
                  }
                  const Photo = await uploadFile(castPhoto, "test-bucket-jonnas", "cast");
                  if (!Photo) {
                    return res.status(400).json({ meesage: "Invalid castsphoto" })
                  }
        
            const newCast = new CastAndCrew({
              originalName,
              nameInMovie,
              castPhoto:Photo,
            });
        
            const savedCast = await newCast.save();

            const movie = await Movie.findById(movieId);
            if (!movie) {
                return res.status(404).json({ message: 'Movie not found' });
            }
            movie.cast.push(savedCast._id);
            movie.castName.push(originalName);
            movie.nameInMovie.push(nameInMovie);
            await movie.save();
            res.status(201).json({ message: 'Cast added successfully!', cast: savedCast });
          } catch (error) {
            res.status(500).json({ message: 'Error adding cast', error });
          }
        },

        createCrew : async (req, res) => {
            try{
                const {originalName, designation, movieId} = req.body;
                
                if (!originalName || !designation) {
                    return res.status(400).json({message : 'missing feilds required'});
                }

                const crewPhoto = req.files ? req.files.crewPhoto : null;
                if (!crewPhoto) {
                    return res.status(400).json({message : 'Invalid image'})
                }
                const CrewPic = await uploadFile(crewPhoto, "test-bucket-jonnas", "crew")
                if(!CrewPic) {
                    return res.status(400).json({message: "Invalid crewpic"})
                }

                const newCrew = new CastAndCrew({
                    originalName,
                    designation,
                    crewPhoto: CrewPic 
                });

                const savedCrew = await newCrew.save();

                const movie = await Movie.findById(movieId);
                if (!movie) {
                    return res.status(404).json({ message: 'Movie not found' });
                }
                movie.crew.push(savedCrew._id);
                movie.crewName.push(originalName);
                movie.designation.push(designation);
                await movie.save();
                res.status(201).json({message : 'Crew added  successfully!', crew: savedCrew  });
            } catch (error) {
                res.status(500).json({message : 'Error adding crew', error});
            }
        },

        updateCrew: async (req, res) => {
            try {
                const { crewId, originalName, designation, movieId } = req.body;
                if (!crewId || !originalName || !designation) {
                    return res.status(400).json({ message: 'Missing fields required' });
                }
                const crew = await CastAndCrew.findById(crewId);
                if (!crew) {
                    return res.status(404).json({ message: 'Crew member not found' });
                }
                let crewPhoto = crew.crewPhoto;
                if (req.files && req.files.crewPhoto) {
                    const newCrewPhoto = req.files.crewPhoto;
                    crewPhoto = await uploadFile(newCrewPhoto, "test-bucket-jonnas", "crew");
                    if (!crewPhoto) {
                        return res.status(400).json({ message: "Invalid crewpic" });
                    }
                }
                crew.originalName = originalName;
                crew.designation = designation;
                crew.crewPhoto = crewPhoto;
                const updatedCrew = await crew.save();
                if (movieId) {
                    const movie = await Movie.findById(movieId);
                    if (!movie) {
                        return res.status(404).json({ message: 'Movie not found' });
                    }
                    const crewIndex = movie.crew.indexOf(crewId);
                    if (crewIndex !== -1) {
                        movie.crewName[crewIndex] = originalName;
                        movie.designation[crewIndex] = designation;
                        await movie.save();
                    } else {
                        return res.status(404).json({ message: 'Crew member not found in movie crew list' });
                    }
                }
                res.status(200).json({ message: 'Crew updated successfully!', crew: updatedCrew });
            } catch (error) {
                res.status(500).json({ message: 'Error updating crew', error });
            }
        },

        updateCast: async (req, res) => {
            try {
              const { castId, originalName, nameInMovie, movieId } = req.body;
          
              if (!castId || !originalName || !nameInMovie) {
                return res.status(400).json({ message: 'Cast ID, original name, and name in movie are required.' });
              }
              const existingCast = await CastAndCrew.findById(castId);
              if (!existingCast) {
                return res.status(404).json({ message: 'Cast not found.' });
              }
              let updatedPhoto = existingCast.castPhoto;
              if (req.files && req.files.castPhoto) {
                const castPhoto = req.files.castPhoto;
                updatedPhoto = await uploadFile(castPhoto, "test-bucket-jonnas", "cast");
                if (!updatedPhoto) {
                  return res.status(400).json({ message: 'Invalid cast photo.' });
                }
              }
              existingCast.originalName = originalName;
              existingCast.nameInMovie = nameInMovie;
              existingCast.castPhoto = updatedPhoto;
          
              const savedCast = await existingCast.save();
              const movie = await Movie.findById(movieId);
              if (!movie) {
                return res.status(404).json({ message: 'Movie not found' });
              }
              const castIndex = movie.cast.indexOf(castId);
              if (castIndex !== -1) {
                movie.castName[castIndex] = originalName;
                movie.nameInMovie[castIndex] = nameInMovie;
                await movie.save();
              } 
              res.status(200).json({ message: 'Cast updated successfully!', cast: savedCast });
            } catch (error) {
              res.status(500).json({ message: 'Error updating cast', error });
            }
          },
          
        






}