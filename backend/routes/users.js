const express = require('express');
const router = express.Router();
const { 
    db, 
    findUserById, 
    findUserByUsername, 
    getAllPosts, 
    getUserPosts 
} = require('../models/database');
const { verifyToken } = require('../middleware/auth'); // Import from middleware

//user suggested
// Get suggested users
router.get('/suggested', verifyToken, (req, res) => {
    try {
        const currentUserId = req.user.userId;
        const currentUser = findUserById(currentUserId);
        
        // Get users not followed by current user
        const suggestedUsers = db.users
            .filter(user => 
                user.id !== currentUserId && 
                !currentUser.following.includes(user.id)
            )
            .slice(0, 5)
            .map(user => ({
                id: user.id,
                username: user.username,
                name: user.name,
                profileImage: user.profileImage,
                bio: user.bio,
                followerCount: user.followers.length
            }));
        
        res.json({
            success: true,
            users: suggestedUsers
        });
        
    } catch (error) {
        console.error('Get suggested users error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching suggested users'
        });
    }
});

// Follow/Unfollow user
router.post('/:userId/follow', verifyToken, (req, res) => {
    try {
        const targetUserId = parseInt(req.params.userId);
        const currentUserId = req.user.userId;
        
        if (targetUserId === currentUserId) {
            return res.status(400).json({
                success: false,
                message: 'Cannot follow yourself'
            });
        }
        
        const currentUser = findUserById(currentUserId);
        const targetUser = findUserById(targetUserId);
        
        if (!targetUser) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        const isFollowing = currentUser.following.includes(targetUserId);
        let action = '';
        
        if (isFollowing) {
            // Unfollow
            const followingIndex = currentUser.following.indexOf(targetUserId);
            currentUser.following.splice(followingIndex, 1);
            
            const followerIndex = targetUser.followers.indexOf(currentUserId);
            if (followerIndex !== -1) {
                targetUser.followers.splice(followerIndex, 1);
            }
            
            action = 'unfollowed';
        } else {
            // Follow
            currentUser.following.push(targetUserId);
            targetUser.followers.push(currentUserId);
            action = 'followed';
        }
        
        res.json({
            success: true,
            message: `Successfully ${action} ${targetUser.username}`,
            following: !isFollowing,
            followingCount: currentUser.following.length,
            followerCount: targetUser.followers.length
        });
        
    } catch (error) {
        console.error('Follow user error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error updating follow status'
        });
    }
});

// Get followers
router.get('/:userId/followers', verifyToken, (req, res) => {
    try {
        const userId = parseInt(req.params.userId);
        const user = findUserById(userId);
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        const followers = user.followers.map(followerId => {
            const follower = findUserById(followerId);
            return {
                id: follower.id,
                username: follower.username,
                name: follower.name,
                profileImage: follower.profileImage,
                bio: follower.bio
            };
        });
        
        res.json({
            success: true,
            followers,
            count: followers.length
        });
        
    } catch (error) {
        console.error('Get followers error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching followers'
        });
    }
});

// Get following
router.get('/:userId/following', verifyToken, (req, res) => {
    try {
        const userId = parseInt(req.params.userId);
        const user = findUserById(userId);
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        const following = user.following.map(followingId => {
            const followingUser = findUserById(followingId);
            return {
                id: followingUser.id,
                username: followingUser.username,
                name: followingUser.name,
                profileImage: followingUser.profileImage,
                bio: followingUser.bio
            };
        });
        
        res.json({
            success: true,
            following,
            count: following.length
        });
        
    } catch (error) {
        console.error('Get following error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching following'
        });
    }
});


// Update user profile
router.put('/profile', verifyToken, (req, res) => {
    try {
        const userId = req.user.userId;
        const { name, bio, profileImage, coverImage } = req.body;
        
        const user = findUserById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        // Update fields if provided
        if (name !== undefined) user.name = name;
        if (bio !== undefined) user.bio = bio;
        if (profileImage !== undefined) user.profileImage = profileImage;
        if (coverImage !== undefined) user.coverImage = coverImage;
        
        const { password, ...userWithoutPassword } = user;
        
        res.json({
            success: true,
            message: 'Profile updated successfully',
            user: userWithoutPassword
        });
        
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error updating profile'
        });
    }
});


// Get user profile
router.get('/:username', verifyToken, (req, res) => {
    try {
        const username = req.params.username;
        const user = findUserByUsername(username);
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        const { password, ...userWithoutPassword } = user;
        
        // Get user's posts
        const posts = getUserPosts(user.id);
        const postsWithUser = posts.map(post => ({
            ...post,
            user: {
                id: user.id,
                username: user.username,
                name: user.name,
                profileImage: user.profileImage
            }
        }));
        
        res.json({
            success: true,
            user: userWithoutPassword,
            posts: postsWithUser,
            postCount: posts.length
        });
        
    } catch (error) {
        console.error('Get user profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching user profile'
        });
    }
});


module.exports = router;