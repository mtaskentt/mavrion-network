const MavrionToken = artifacts.require("MavrionToken");

module.exports = function (deployer) {
  deployer.deploy(MavrionToken);
};
