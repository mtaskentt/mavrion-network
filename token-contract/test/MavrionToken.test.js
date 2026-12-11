const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MavrionToken", function () {
  async function deployToken(initialRecipientAddress) {
    const [deployer, recipient, spender] = await ethers.getSigners();
    const Token = await ethers.getContractFactory("MavrionToken");
    const initialRecipient = initialRecipientAddress || deployer.address;
    const token = await Token.deploy(initialRecipient);
    await token.waitForDeployment();
    return { token, deployer, recipient, spender };
  }

  it("sets the expected metadata and assigns the fixed supply to the configured recipient", async function () {
    const [, recipient] = await ethers.getSigners();
    const { token, deployer } = await deployToken(recipient.address);
    const expected = 150_000_000n * 10n ** 18n;

    expect(await token.name()).to.equal("MAVRION");
    expect(await token.symbol()).to.equal("MAVRION");
    expect(await token.decimals()).to.equal(18);
    expect(await token.totalSupply()).to.equal(expected);
    expect(await token.balanceOf(recipient.address)).to.equal(expected);
    expect(await token.balanceOf(deployer.address)).to.equal(0n);
  });

  it("rejects a zero initial recipient", async function () {
    const Token = await ethers.getContractFactory("MavrionToken");
    await expect(Token.deploy(ethers.ZeroAddress)).to.be.revertedWith("MAVRION: zero recipient");
  });

  it("transfers tokens and rejects insufficient balances", async function () {
    const { token, deployer, recipient } = await deployToken();
    const amount = 125n * 10n ** 18n;

    await expect(token.transfer(recipient.address, amount))
      .to.emit(token, "Transfer")
      .withArgs(deployer.address, recipient.address, amount);

    expect(await token.balanceOf(recipient.address)).to.equal(amount);
    await expect(token.connect(recipient).transfer(deployer.address, amount + 1n))
      .to.be.revertedWith("MAVRION: insufficient balance");
  });

  it("supports approve and transferFrom allowance flow", async function () {
    const { token, deployer, recipient, spender } = await deployToken();
    const amount = 50n * 10n ** 18n;

    await token.approve(spender.address, amount);
    await expect(token.connect(spender).transferFrom(deployer.address, recipient.address, amount))
      .to.emit(token, "Transfer")
      .withArgs(deployer.address, recipient.address, amount);

    expect(await token.allowance(deployer.address, spender.address)).to.equal(0n);
    expect(await token.balanceOf(recipient.address)).to.equal(amount);
  });

  it("burns only the caller's tokens and reduces total supply", async function () {
    const { token, deployer, recipient } = await deployToken();
    const amount = 10n * 10n ** 18n;
    await token.transfer(recipient.address, amount);

    await expect(token.connect(recipient).burn(amount))
      .to.emit(token, "Transfer")
      .withArgs(recipient.address, ethers.ZeroAddress, amount);

    expect(await token.totalSupply()).to.equal(150_000_000n * 10n ** 18n - amount);
    expect(await token.balanceOf(recipient.address)).to.equal(0n);
    expect(await token.balanceOf(deployer.address)).to.equal(150_000_000n * 10n ** 18n - amount);
  });

  it("does not expose a post-deployment mint function", async function () {
    const { token } = await deployToken();
    expect(token.interface.fragments.some((fragment) =>
      fragment.type === "function" && fragment.name.toLowerCase().includes("mint")
    )).to.equal(false);
  });
});
